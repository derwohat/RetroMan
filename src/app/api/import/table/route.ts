import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/api/auth";
import { parseItemFields } from "@/lib/api/itemFields";
import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { fileUnknownLinkedValues } from "@/lib/tags/linkedField";
import { isFixedKey } from "@/lib/import/fields";
import { interpretRow, type FieldDef, type FieldKind, type Problem } from "@/lib/import/rows";

/**
 * Import from a table (1.16). The browser reads the CSV and sends the rows as
 * plain text; this route is the authority.
 *
 * With `dryRun` it answers per row (new / duplicate / error) and writes nothing —
 * that is what the preview shows, so the preview and the import cannot disagree.
 * Without it, every row that is fine is written in ONE transaction, together
 * with the fields the file needs; rows with errors are never written.
 *
 * Security-relevant, in this order:
 *  - the session decides whose data this is; a collection id from the body is
 *    only ever looked up among the caller's own collections,
 *  - every cell is converted again here, whatever the browser showed,
 *  - hard limits on size, rows, fields and lengths come before any work.
 */

const MAX_BODY_BYTES = 8 * 1024 * 1024;
const MAX_ROWS = 5_000;
const MAX_FIELDS = 100;
const MAX_CELL = 20_000;
const MAX_FIELD_NAME = 100;
const CHUNK = 500;
const TRANSACTION_TIMEOUT_MS = 120_000;

const FIELD_KINDS: readonly FieldKind[] = ["TEXT", "TEXTAREA", "NUMBER", "DATE", "SELECT", "BOOLEAN"];
/** What the import may create. SELECT needs options and BOOLEAN has no editor, so neither is made here. */
const CREATABLE: readonly FieldKind[] = ["TEXT", "NUMBER", "DATE"];

type FieldSpec = { id: string; name: string; type: FieldKind; fieldKey: string };
type RowIn = { line: number; collectionId: string; values: Record<string, string> };
type Body = {
  dryRun: boolean;
  duplicates: "skip" | "create";
  fields: FieldSpec[];
  sectionFieldId: string | null;
  rows: RowIn[];
};

type RowStatus = "new" | "duplicate" | "error";
type RowOut = { line: number; status: RowStatus; problem?: Problem };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function parseBody(raw: unknown): { ok: true; body: Body } | { ok: false; message: string } {
  if (!isRecord(raw)) return { ok: false, message: "Ungültige Anfrage." };
  if (typeof raw.dryRun !== "boolean") return { ok: false, message: "dryRun fehlt." };
  if (raw.duplicates !== "skip" && raw.duplicates !== "create") return { ok: false, message: "duplicates muss skip oder create sein." };
  if (!Array.isArray(raw.fields) || raw.fields.length > MAX_FIELDS) return { ok: false, message: "Zu viele Felder (höchstens 100)." };
  if (!Array.isArray(raw.rows) || raw.rows.length === 0) return { ok: false, message: "Keine Zeilen im Import." };
  if (raw.rows.length > MAX_ROWS) return { ok: false, message: "Höchstens 5000 Zeilen pro Import." };

  const fields: FieldSpec[] = [];
  const ids = new Set<string>();
  const keys = new Set<string>();
  for (const f of raw.fields) {
    if (!isRecord(f) || typeof f.id !== "string" || !/^f\d{1,3}$/.test(f.id) || ids.has(f.id)) return { ok: false, message: "Ungültiges Feld." };
    if (typeof f.name !== "string" || f.name.trim() === "" || f.name.length > MAX_FIELD_NAME) return { ok: false, message: "Ungültiger Feldname." };
    if (typeof f.fieldKey !== "string" || !/^[a-z][a-z0-9_]{0,49}$/.test(f.fieldKey) || keys.has(f.fieldKey)) {
      return { ok: false, message: `Feld „${f.name}“: Schlüssel ungültig oder doppelt.` };
    }
    if (typeof f.type !== "string" || !(FIELD_KINDS as readonly string[]).includes(f.type)) return { ok: false, message: "Ungültiger Feldtyp." };
    ids.add(f.id);
    keys.add(f.fieldKey);
    fields.push({ id: f.id, name: f.name.trim(), type: f.type as FieldKind, fieldKey: f.fieldKey });
  }

  let sectionFieldId: string | null = null;
  if (raw.sectionFieldId !== null && raw.sectionFieldId !== undefined) {
    if (typeof raw.sectionFieldId !== "string" || !ids.has(raw.sectionFieldId)) return { ok: false, message: "Ungültiges Abschnittsfeld." };
    sectionFieldId = raw.sectionFieldId;
  }

  const rows: RowIn[] = [];
  for (const r of raw.rows) {
    if (!isRecord(r) || typeof r.line !== "number" || !Number.isInteger(r.line) || r.line < 0) return { ok: false, message: "Ungültige Zeile." };
    if (typeof r.collectionId !== "string" || r.collectionId.length > 64) return { ok: false, message: `Zeile ${r.line}: Sammlung fehlt.` };
    if (!isRecord(r.values)) return { ok: false, message: `Zeile ${r.line}: Werte fehlen.` };
    const values: Record<string, string> = {};
    for (const [k, v] of Object.entries(r.values)) {
      if (!isFixedKey(k) && !ids.has(k)) return { ok: false, message: `Zeile ${r.line}: unbekanntes Ziel „${k.slice(0, 40)}“.` };
      if (typeof v !== "string") return { ok: false, message: `Zeile ${r.line}: Wert von „${k}“ ist kein Text.` };
      // A cell far beyond any field's limit is refused before it is converted.
      if (v.length > MAX_CELL * 2) return { ok: false, message: `Zeile ${r.line}: Wert von „${k}“ ist zu lang.` };
      values[k] = v;
    }
    rows.push({ line: r.line, collectionId: r.collectionId, values });
  }
  return { ok: true, body: { dryRun: raw.dryRun, duplicates: raw.duplicates, fields, sectionFieldId, rows } };
}

type CollectionWithFields = Prisma.CollectionGetPayload<{ include: { fields: true } }>;

function defsFor(collection: CollectionWithFields, specs: readonly FieldSpec[]): Map<string, FieldDef> {
  const byKey = new Map(collection.fields.map((f) => [f.fieldKey, f]));
  const defs = new Map<string, FieldDef>();
  for (const spec of specs) {
    const existing = byKey.get(spec.fieldKey);
    defs.set(
      spec.id,
      existing
        ? { id: spec.id, name: existing.name, type: existing.fieldType as FieldKind, options: existing.options }
        : { id: spec.id, name: spec.name, type: spec.type, options: [] },
    );
  }
  return defs;
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // A form on another site can send a text/plain body; a JSON body it cannot.
  if (!(req.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Erwartet application/json." }, { status: 415 });
  }
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return NextResponse.json({ error: "Die Anfrage ist größer als 8 MB." }, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON." }, { status: 400 });
  }
  const parsed = parseBody(json);
  if (!parsed.ok) return NextResponse.json({ error: parsed.message }, { status: 422 });
  const body = parsed.body;

  try {
    // Only this person's own collections, ever (see 1.14.1).
    const collections = await prisma.collection.findMany({
      where: { userId },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: { fields: { orderBy: { order: "asc" } } },
    });
    if (collections.length === 0) return NextResponse.json({ error: "Keine Sammlung vorhanden." }, { status: 400 });
    const byId = new Map(collections.map((c) => [c.id, c]));
    const byName = new Map<string, CollectionWithFields>();
    for (const c of collections) if (!byName.has(c.name.trim().toLowerCase())) byName.set(c.name.trim().toLowerCase(), c);
    const defCache = new Map<string, Map<string, FieldDef>>();
    const defsOf = (c: CollectionWithFields): Map<string, FieldDef> => {
      let d = defCache.get(c.id);
      if (!d) {
        d = defsFor(c, body.fields);
        defCache.set(c.id, d);
      }
      return d;
    };

    // ── 1. Interpret every row ────────────────────────────────────────────
    type Ready = {
      line: number;
      collection: CollectionWithFields;
      title: string;
      itemData: Record<string, unknown>;
      coverUrl: string | null;
      custom: Array<{ specId: string; value: string }>;
      sectionValue: string;
    };
    const out: RowOut[] = [];
    const ready: Ready[] = [];

    for (const row of body.rows) {
      const nameOverride = (row.values.collection ?? "").trim();
      const collection = nameOverride !== "" ? byName.get(nameOverride.toLowerCase()) : byId.get(row.collectionId);
      if (!collection) {
        out.push({ line: row.line, status: "error", problem: { code: "collectionUnknown", field: "collection", value: nameOverride.slice(0, 80) } });
        continue;
      }
      const result = interpretRow(row.values, defsOf(collection));
      if (!result.ok) {
        out.push({ line: row.line, status: "error", problem: result.problem });
        continue;
      }
      // The same limits as the manual form: one place decides what an entry may hold.
      const checked = parseItemFields(result.item);
      if (!checked.ok) {
        out.push({ line: row.line, status: "error", problem: { code: "range", field: checked.field, value: "" } });
        continue;
      }
      const sectionValue = body.sectionFieldId
        ? (result.custom.find((c) => c.fieldId === body.sectionFieldId)?.value ?? "")
        : "";
      ready.push({
        line: row.line,
        collection,
        title: result.title,
        itemData: checked.data,
        coverUrl: result.coverUrl,
        custom: result.custom.map((c) => ({ specId: c.fieldId, value: c.value })),
        sectionValue,
      });
      out.push({ line: row.line, status: "new" });
    }

    // ── 2. Duplicates: against what is already in RetroMan, never within the file ──
    const sectionSpec = body.fields.find((f) => f.id === body.sectionFieldId);
    const involved = [...new Set(ready.map((r) => r.collection.id))];
    const known = new Set<string>();
    if (involved.length > 0) {
      const existing = await prisma.item.findMany({
        where: { userId, collectionId: { in: involved } },
        select: {
          collectionId: true,
          title: true,
          year: true,
          ...(sectionSpec ? { customFields: { where: { field: { fieldKey: sectionSpec.fieldKey } }, select: { value: true } } } : {}),
        },
      });
      for (const e of existing) {
        const section = (("customFields" in e ? e.customFields : undefined) as Array<{ value: string }> | undefined)?.[0]?.value ?? "";
        known.add(dupKey(e.collectionId, e.title, e.year, section));
      }
    }
    const readyByLine = new Map(ready.map((r) => [r.line, r]));
    const lineIsDuplicate = new Set<number>();
    for (const o of out) {
      if (o.status !== "new") continue;
      const r = readyByLine.get(o.line);
      if (!r) continue;
      const year = typeof r.itemData.year === "number" ? r.itemData.year : null;
      if (known.has(dupKey(r.collection.id, r.title, year, r.sectionValue))) {
        o.status = "duplicate";
        lineIsDuplicate.add(r.line);
      }
    }

    const toWrite = ready.filter((r) => !lineIsDuplicate.has(r.line) || body.duplicates === "create");

    // ── 3. Which fields the file needs that the collections do not have yet ──
    const plan = new Map<string, FieldSpec[]>(); // collection id → fields to create
    for (const c of involved.map((id) => byId.get(id)).filter((c): c is CollectionWithFields => c !== undefined)) {
      const rowsHere = toWrite.filter((r) => r.collection.id === c.id);
      const have = new Set(c.fields.map((f) => f.fieldKey));
      const missing: FieldSpec[] = [];
      for (const spec of body.fields) {
        if (have.has(spec.fieldKey)) continue;
        if (!rowsHere.some((r) => r.custom.some((v) => v.specId === spec.id))) continue;
        if (!CREATABLE.includes(spec.type)) {
          return NextResponse.json({ error: `Das Feld „${spec.name}“ kann der Import nicht anlegen (nur Text, Zahl, Datum).` }, { status: 422 });
        }
        missing.push(spec);
      }
      if (missing.length > 0) plan.set(c.id, missing);
    }
    const newFields = [...plan.entries()].map(([collectionId, specs]) => ({
      collectionId,
      collectionName: byId.get(collectionId)?.name ?? "",
      names: specs.map((s) => s.name),
    }));

    const counts = {
      new: out.filter((o) => o.status === "new").length,
      duplicate: out.filter((o) => o.status === "duplicate").length,
      error: out.filter((o) => o.status === "error").length,
    };

    if (body.dryRun) return NextResponse.json({ dryRun: true, rows: out, counts, newFields });
    if (toWrite.length === 0) return NextResponse.json({ error: "Es gibt nichts zu importieren." }, { status: 422 });

    // ── 4. Write, all or nothing ──────────────────────────────────────────
    const createdFieldCount = await prisma.$transaction(
      async (tx) => {
        const fieldIds = new Map<string, string>(); // `${collectionId}|${specId}` → CollectionField.id
        for (const c of collections) {
          for (const spec of body.fields) {
            const f = c.fields.find((x) => x.fieldKey === spec.fieldKey);
            if (f) fieldIds.set(`${c.id}|${spec.id}`, f.id);
          }
        }
        let created = 0;
        for (const [collectionId, specs] of plan) {
          const base = byId.get(collectionId)?.fields.length ?? 0;
          let order = base;
          for (const spec of specs) {
            const f = await tx.collectionField.create({
              data: { collectionId, name: spec.name, fieldKey: spec.fieldKey, fieldType: spec.type, order: order++ },
              select: { id: true },
            });
            fieldIds.set(`${collectionId}|${spec.id}`, f.id);
            created += 1;
          }
        }

        const items: Prisma.ItemCreateManyInput[] = [];
        const images: Prisma.ItemImageCreateManyInput[] = [];
        const values: Prisma.ItemCustomFieldCreateManyInput[] = [];
        for (const r of toWrite) {
          const id = randomUUID();
          items.push({
            ...(r.itemData as Partial<Prisma.ItemCreateManyInput>),
            // After the spread on purpose, as in the item routes: nothing in the
            // data may override whose entry this is or where it goes.
            id,
            userId,
            collectionId: r.collection.id,
            title: r.title,
          });
          if (r.coverUrl) images.push({ itemId: id, url: r.coverUrl, order: 0, isPrimary: true });
          for (const v of r.custom) {
            const fieldId = fieldIds.get(`${r.collection.id}|${v.specId}`);
            if (fieldId) values.push({ itemId: id, fieldId, value: v.value });
          }
        }
        for (let i = 0; i < items.length; i += CHUNK) await tx.item.createMany({ data: items.slice(i, i + CHUNK) });
        for (let i = 0; i < images.length; i += CHUNK) await tx.itemImage.createMany({ data: images.slice(i, i + CHUNK) });
        for (let i = 0; i < values.length; i += CHUNK) await tx.itemCustomField.createMany({ data: values.slice(i, i + CHUNK) });
        return created;
      },
      { timeout: TRANSACTION_TIMEOUT_MS, maxWait: 10_000 },
    );

    // Codebook docs/data-standards.md, rule 3, as in the JSON import: values
    // that are not in the list yet are filed there and named in the result.
    // After the transaction, so a rolled-back import leaves nothing behind.
    const newListValues = await fileUnknownLinkedValues(
      toWrite.map((r) => ({
        store: typeof r.itemData.store === "string" ? r.itemData.store : null,
        location: typeof r.itemData.location === "string" ? r.itemData.location : null,
      })),
      userId,
    );

    const touched = [...new Set(toWrite.map((r) => r.collection.id))].map((id) => ({ id, name: byId.get(id)?.name ?? "" }));
    return NextResponse.json({
      dryRun: false,
      created: toWrite.length,
      skippedDuplicates: body.duplicates === "skip" ? counts.duplicate : 0,
      errors: counts.error,
      createdFields: createdFieldCount,
      newListValues,
      collections: touched,
      rows: out,
    });
  } catch (err) {
    console.error("[POST /api/import/table]", err);
    return NextResponse.json({ error: "Der Import ist fehlgeschlagen. Es wurde nichts angelegt." }, { status: 500 });
  }
}

/** Title and section compare without regard to case; the year compares as a number. */
function dupKey(collectionId: string, title: string, year: number | null, section: string): string {
  return `${collectionId}|${title.trim().toLowerCase()}|${year ?? ""}|${section.trim().toLowerCase()}`;
}
