/**
 * From the person's choices to the request the server gets (1.16): which target
 * each column fills, which fields the import has to create, and the rows to send.
 * Pure on purpose, so what the page sends is covered by a test and not only by a look.
 */

import { fieldKeyFromName, guessFieldType, type FieldValueType } from "./convert.ts";
import { suggestFixed, type FixedKey } from "./fields.ts";
import type { TableLayout, TableRow } from "./structure.ts";

export type Target =
  | { kind: "none" }
  | { kind: "fixed"; key: FixedKey }
  /** A field the collection already has. */
  | { kind: "custom"; fieldKey: string; name: string; type: string }
  | { kind: "new"; name: string; type: FieldValueType };

export type SectionTarget =
  | { kind: "none" }
  | { kind: "new"; name: string }
  | { kind: "custom"; fieldKey: string; name: string; type: string };

export type ExistingField = { fieldKey: string; name: string; fieldType: string };

export type FieldSpec = { id: string; name: string; type: string; fieldKey: string };

export const SKIP_SECTION = "__skip__";

export function columnValues(layout: TableLayout, column: number): string[] {
  const out: string[] = [];
  for (const item of layout.items) if (item.kind === "row" && !item.total) out.push(item.cells[column] ?? "");
  return out;
}

/**
 * A first mapping from the column names and, above all, from their values: a
 * column named "Status" that holds "Lager" and "Verkauft" does not become
 * RetroMan's status. Columns without a single value are left out, they would
 * only create empty fields. What has no home becomes a new field of the type
 * its values suggest.
 */
export function suggestMapping(
  headers: readonly string[],
  layout: TableLayout,
  existing: readonly ExistingField[],
  fallbackName: (column: number) => string,
): Target[] {
  const used = new Set<FixedKey>();
  const usedKeys = new Set<string>();
  const targets: Target[] = headers.map((header, i): Target => {
    const values = columnValues(layout, i);
    if (values.every((v) => v.trim() === "")) return { kind: "none" };
    const fixed = suggestFixed(header, values);
    if (fixed && !used.has(fixed)) {
      used.add(fixed);
      return { kind: "fixed", key: fixed };
    }
    const name = header.trim() === "" ? fallbackName(i) : header.trim();
    const key = fieldKeyFromName(name);
    const have = existing.find((f) => f.fieldKey === key);
    if (have && !usedKeys.has(key)) {
      usedKeys.add(key);
      return { kind: "custom", fieldKey: have.fieldKey, name: have.name, type: have.fieldType };
    }
    if (usedKeys.has(key)) return { kind: "none" };
    usedKeys.add(key);
    return { kind: "new", name, type: guessFieldType(values) };
  });

  // Nothing matched "title": the first plain-text column is the best guess.
  if (!used.has("title")) {
    const at = targets.findIndex((t, i) => t.kind === "new" && t.type === "TEXT" && columnValues(layout, i).length > 0);
    if (at >= 0) targets[at] = { kind: "fixed", key: "title" };
  }
  return targets;
}

export type Conflict = { code: "sameField"; name: string } | { code: "noName" } | { code: "noTitle" };

export type Plan = {
  specs: FieldSpec[];
  /** Spec id per column, null where the column fills a fixed field or nothing. */
  columnSpec: Array<string | null>;
  sectionSpec: string | null;
  conflict: Conflict | null;
};

export function planFields(targets: readonly Target[], section: SectionTarget): Plan {
  const specs: FieldSpec[] = [];
  const keys = new Map<string, string>();
  let conflict: Conflict | null = null;

  const add = (name: string, type: string, fieldKey: string): string | null => {
    if (keys.has(fieldKey)) {
      conflict ??= { code: "sameField", name };
      return null;
    }
    const id = `f${specs.length}`;
    specs.push({ id, name, type, fieldKey });
    keys.set(fieldKey, id);
    return id;
  };

  const columnSpec = targets.map((t): string | null => {
    if (t.kind === "custom") return add(t.name, t.type, t.fieldKey);
    if (t.kind === "new") {
      const name = t.name.trim();
      if (name === "") {
        conflict ??= { code: "noName" };
        return null;
      }
      return add(name, t.type, fieldKeyFromName(name));
    }
    return null;
  });

  let sectionSpec: string | null = null;
  if (section.kind === "custom") sectionSpec = add(section.name, section.type, section.fieldKey);
  else if (section.kind === "new") {
    const name = section.name.trim();
    if (name === "") conflict ??= { code: "noName" };
    else sectionSpec = add(name, "TEXT", fieldKeyFromName(name));
  }

  const fixedTitle = targets.some((t) => t.kind === "fixed" && t.key === "title");
  if (!fixedTitle) conflict ??= { code: "noTitle" };

  return { specs, columnSpec, sectionSpec, conflict };
}

export type RequestRow = { line: number; collectionId: string; values: Record<string, string> };

/**
 * The rows to send: `include` is the person's selection, `collectionOf` the
 * target of a section (null = skip it). Cells go over as they stand in the
 * file; the server converts them.
 */
export function buildRows(
  layout: TableLayout,
  targets: readonly Target[],
  plan: Plan,
  include: (row: TableRow) => boolean,
  collectionOf: (section: string) => string | null,
): RequestRow[] {
  const rows: RequestRow[] = [];
  for (const item of layout.items) {
    if (item.kind !== "row" || !include(item)) continue;
    const collectionId = collectionOf(item.section);
    if (collectionId === null) continue;
    const values: Record<string, string> = {};
    targets.forEach((t, i) => {
      const cell = item.cells[i] ?? "";
      if (cell.trim() === "") return;
      if (t.kind === "fixed") values[t.key] = cell;
      else if (plan.columnSpec[i]) values[plan.columnSpec[i] as string] = cell;
    });
    if (plan.sectionSpec && item.section !== "") values[plan.sectionSpec] = item.section;
    rows.push({ line: item.line, collectionId, values });
  }
  return rows;
}
