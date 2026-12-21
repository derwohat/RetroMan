"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "@/components/LanguageProvider";
import { errorText } from "@/lib/api/errorText";
import { CsvError, decodeCsv, parseCsv, MAX_FILE_BYTES, type CsvEncoding, type ParsedCsv } from "@/lib/import/csv";
import { guessFieldType, type FieldValueType } from "@/lib/import/convert";
import { FIXED_KEYS, isFixedKey, type FixedKey } from "@/lib/import/fields";
import {
  SKIP_SECTION,
  buildRows,
  columnValues,
  planFields,
  suggestMapping,
  type ExistingField,
  type SectionTarget,
  type Target,
} from "@/lib/import/plan";
import type { Problem, ProblemCode } from "@/lib/import/rows";
import { guessHeaderIndex, walkTable, type TableRow } from "@/lib/import/structure";
import { CardPanel } from "@/components/ui/CardPanel";

type CollectionInfo = { id: string; name: string; fields: ExistingField[] };
type LoadedFile = { name: string; parsed: ParsedCsv; encoding: CsvEncoding };
type ServerRow = { line: number; status: "new" | "duplicate" | "error"; problem?: Problem };
type NewFieldNote = { collectionId: string; collectionName: string; names: string[] };
type Preview = {
  state: "idle" | "loading" | "ready" | "error";
  rows: Map<number, ServerRow>;
  counts: { new: number; duplicate: number; error: number };
  newFields: NewFieldNote[];
  message: string;
};
type Done = {
  created: number;
  skippedDuplicates: number;
  errors: number;
  createdFields: number;
  newListValues: number;
  collections: Array<{ id: string; name: string }>;
};

const IDLE: Preview = { state: "idle", rows: new Map(), counts: { new: 0, duplicate: 0, error: 0 }, newFields: [], message: "" };
const PREVIEW_DELAY_MS = 400;
const SHOWN_ROWS = 300;
const HEADER_CHOICES = 10;
const DEFAULT_SECTION_FIELD = "Plattform";
const SAMPLE_ROW_LIMIT = 40;

const PROBLEM_CODES: readonly ProblemCode[] = [
  "titleMissing", "tooLong", "notNumber", "notInteger", "notYear", "notDate", "notBool", "negative", "range",
  "unknownCondition", "unknownStatus", "optionUnknown", "badUrl", "collectionUnknown", "unknownSaleStatus", "saleDataWithoutSold",
];

const fill = (template: string, vars: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Reads the collections answer; anything unexpected is dropped, not trusted. */
function parseCollections(data: unknown): CollectionInfo[] {
  if (!Array.isArray(data)) return [];
  const out: CollectionInfo[] = [];
  for (const c of data) {
    if (!isRecord(c) || typeof c.id !== "string" || typeof c.name !== "string") continue;
    const fields: ExistingField[] = [];
    if (Array.isArray(c.fields)) {
      for (const f of c.fields) {
        if (isRecord(f) && typeof f.fieldKey === "string" && typeof f.name === "string" && typeof f.fieldType === "string") {
          fields.push({ fieldKey: f.fieldKey, name: f.name, fieldType: f.fieldType });
        }
      }
    }
    out.push({ id: c.id, name: c.name, fields });
  }
  return out;
}

function parsePreview(data: unknown): Preview | null {
  if (!isRecord(data) || !Array.isArray(data.rows) || !isRecord(data.counts)) return null;
  const rows = new Map<number, ServerRow>();
  for (const r of data.rows) {
    if (!isRecord(r) || typeof r.line !== "number") continue;
    if (r.status !== "new" && r.status !== "duplicate" && r.status !== "error") continue;
    let problem: Problem | undefined;
    if (isRecord(r.problem) && typeof r.problem.code === "string" && typeof r.problem.field === "string" && typeof r.problem.value === "string") {
      if ((PROBLEM_CODES as readonly string[]).includes(r.problem.code)) {
        problem = { code: r.problem.code as ProblemCode, field: r.problem.field, value: r.problem.value };
      }
    }
    rows.set(r.line, { line: r.line, status: r.status, problem });
  }
  const c = data.counts;
  const num = (v: unknown): number => (typeof v === "number" ? v : 0);
  const newFields: NewFieldNote[] = [];
  if (Array.isArray(data.newFields)) {
    for (const n of data.newFields) {
      if (isRecord(n) && typeof n.collectionId === "string" && typeof n.collectionName === "string" && Array.isArray(n.names)) {
        newFields.push({ collectionId: n.collectionId, collectionName: n.collectionName, names: n.names.filter((x): x is string => typeof x === "string") });
      }
    }
  }
  return { state: "ready", rows, counts: { new: num(c.new), duplicate: num(c.duplicate), error: num(c.error) }, newFields, message: "" };
}

function parseDone(data: unknown): Done | null {
  if (!isRecord(data) || typeof data.created !== "number") return null;
  const num = (v: unknown): number => (typeof v === "number" ? v : 0);
  const collections: Array<{ id: string; name: string }> = [];
  if (Array.isArray(data.collections)) {
    for (const c of data.collections) if (isRecord(c) && typeof c.id === "string" && typeof c.name === "string") collections.push({ id: c.id, name: c.name });
  }
  return {
    created: data.created,
    skippedDuplicates: num(data.skippedDuplicates),
    errors: num(data.errors),
    createdFields: num(data.createdFields),
    newListValues: num(data.newListValues),
    collections,
  };
}

const targetValue = (t: Target): string => (t.kind === "fixed" ? `fixed:${t.key}` : t.kind === "custom" ? `custom:${t.fieldKey}` : t.kind === "new" ? "new" : "");

function Chip({ tone, children }: { tone: "new" | "dup" | "err" | "off"; children: ReactNode }): ReactNode {
  const cls = {
    new: "bg-status-ok/15 text-status-ok-text",
    dup: "bg-status-warn/15 text-status-warn-text",
    err: "bg-destructive/15 text-destructive-text",
    off: "border border-border bg-muted text-muted-foreground",
  }[tone];
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{children}</span>;
}

export function TableImport(): ReactNode {
  const { t } = useTranslations();
  const ti = t.tableImport;

  const [collections, setCollections] = useState<CollectionInfo[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [fileError, setFileError] = useState("");
  const [headerIndex, setHeaderIndex] = useState(0);
  const [sectionRows, setSectionRows] = useState(true);
  const [baseId, setBaseId] = useState("");
  const [targets, setTargets] = useState<Target[]>([]);
  const [sectionTarget, setSectionTarget] = useState<SectionTarget>({ kind: "new", name: DEFAULT_SECTION_FIELD });
  const [sectionChoice, setSectionChoice] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const [dupMode, setDupMode] = useState<"skip" | "create">("skip");
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [preview, setPreview] = useState<Preview>(IDLE);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/collections")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("collections"))))
      .then((data: unknown) => {
        if (cancelled) return;
        const list = parseCollections(data);
        setCollections(list);
        if (list.length > 0) setBaseId(list[0].id);
        else setLoadError(ti.errNoCollections);
      })
      .catch(() => { if (!cancelled) setLoadError(ti.errServer); });
    return () => { cancelled = true; };
  }, [ti.errNoCollections, ti.errServer]);

  const base = collections?.find((c) => c.id === baseId) ?? null;
  const columnFallback = useCallback((i: number): string => fill(ti.colFallback, { n: i + 1 }), [ti.colFallback]);

  const layout = useMemo(
    () => (file ? walkTable(file.parsed, headerIndex, { sectionRows }) : null),
    [file, headerIndex, sectionRows],
  );
  const headers = useMemo(
    () => (file ? Array.from({ length: file.parsed.width }, (_, i) => (file.parsed.rows[headerIndex]?.[i] ?? "").trim()) : []),
    [file, headerIndex],
  );
  const hasSections = sectionRows && (layout?.sections.length ?? 0) > 0;
  const plan = useMemo(() => planFields(targets, hasSections ? sectionTarget : { kind: "none" }), [targets, sectionTarget, hasSections]);

  /** The collection a section goes to: the person's choice, else the one with the same name, else the base. */
  const collectionForSection = useCallback((section: string): string | null => {
    if (section === "") return baseId;
    const chosen = sectionChoice[section];
    if (chosen === SKIP_SECTION) return null;
    if (chosen) return chosen;
    const sameName = collections?.find((c) => c.name.trim().toLowerCase() === section.toLowerCase());
    return sameName ? sameName.id : baseId;
  }, [sectionChoice, collections, baseId]);

  const requestRows = useMemo(
    () => (layout ? buildRows(layout, targets, plan, (r) => overrides[r.index] ?? !r.total, collectionForSection) : []),
    [layout, targets, plan, overrides, collectionForSection],
  );

  // The preview is the server's answer: the same checks the import runs.
  useEffect(() => {
    if (!file || plan.conflict || requestRows.length === 0) {
      setPreview(IDLE);
      return;
    }
    setPreview((p) => ({ ...p, state: "loading", message: "" }));
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/import/table", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dryRun: true, duplicates: dupMode, fields: plan.specs, sectionFieldId: plan.sectionSpec, rows: requestRows }),
          signal: controller.signal,
        });
        if (!res.ok) {
          setPreview({ ...IDLE, state: "error", message: await errorText(res, ti.errPreview) });
          return;
        }
        const parsed = parsePreview(await res.json());
        setPreview(parsed ?? { ...IDLE, state: "error", message: ti.errPreview });
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setPreview({ ...IDLE, state: "error", message: ti.errPreview });
      }
    }, PREVIEW_DELAY_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [file, plan, requestRows, dupMode, ti.errPreview]);

  /** A new reading of the file: header, headings, and a first mapping. */
  const reread = useCallback((parsed: ParsedCsv, hdr: number, sections: boolean, collection: CollectionInfo | null) => {
    const lay = walkTable(parsed, hdr, { sectionRows: sections });
    const hs = Array.from({ length: parsed.width }, (_, i) => (parsed.rows[hdr]?.[i] ?? "").trim());
    setTargets(suggestMapping(hs, lay, collection?.fields ?? [], columnFallback));
    setOverrides({});
  }, [columnFallback]);

  async function loadFile(f: File): Promise<void> {
    setFileError("");
    setDone(null);
    setImportError("");
    if (f.size > MAX_FILE_BYTES) {
      setFileError(ti.errTooLarge);
      return;
    }
    try {
      const decoded = decodeCsv(new Uint8Array(await f.arrayBuffer()));
      const parsed = parseCsv(decoded.text);
      if (parsed.rows.length === 0 || parsed.width === 0) {
        setFileError(ti.errNoRows);
        return;
      }
      const hdr = guessHeaderIndex(parsed.rows);
      if (parsed.rows.length <= hdr + 1) {
        setFileError(ti.errNoRows);
        return;
      }
      setFile({ name: f.name, parsed, encoding: decoded.encoding });
      setHeaderIndex(hdr);
      setSectionRows(true);
      setSectionChoice({});
      setSectionTarget({ kind: "new", name: DEFAULT_SECTION_FIELD });
      reread(parsed, hdr, true, base);
    } catch (e) {
      if (e instanceof CsvError) {
        setFileError(e.code === "too_large" ? ti.errTooLarge : e.code === "too_many_records" ? ti.errTooManyRecords : ti.errTooManyColumns);
      } else {
        setFileError(ti.errRead);
      }
    }
  }

  function onPick(e: ChangeEvent<HTMLInputElement>): void {
    const f = e.target.files?.[0];
    if (f) void loadFile(f);
    e.target.value = "";
  }
  function onDrop(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void loadFile(f);
  }

  function changeHeader(index: number): void {
    if (!file) return;
    setHeaderIndex(index);
    reread(file.parsed, index, sectionRows, base);
  }
  function changeSections(on: boolean): void {
    setSectionRows(on);
    if (file) reread(file.parsed, headerIndex, on, base);
  }

  function changeTarget(column: number, value: string): void {
    setTargets((prev) => {
      const next = prev.slice();
      if (value === "") next[column] = { kind: "none" };
      else if (value === "new") {
        const name = headers[column] !== "" ? headers[column] : columnFallback(column);
        next[column] = { kind: "new", name, type: layout ? guessFieldType(columnValues(layout, column)) : "TEXT" };
      } else if (value.startsWith("fixed:")) {
        const key = value.slice(6);
        if (!isFixedKey(key)) return prev;
        // A fixed field has one source: taking it from another column releases that one.
        for (let i = 0; i < next.length; i += 1) {
          const other = next[i];
          if (i !== column && other.kind === "fixed" && other.key === key) next[i] = { kind: "none" };
        }
        next[column] = { kind: "fixed", key };
      } else if (value.startsWith("custom:")) {
        const field = base?.fields.find((f) => f.fieldKey === value.slice(7));
        if (!field) return prev;
        next[column] = { kind: "custom", fieldKey: field.fieldKey, name: field.name, type: field.fieldType };
      }
      return next;
    });
  }
  function patchNew(column: number, patch: Partial<{ name: string; type: FieldValueType }>): void {
    setTargets((prev) => {
      const cur = prev[column];
      if (cur?.kind !== "new") return prev;
      const next = prev.slice();
      next[column] = { ...cur, ...patch };
      return next;
    });
  }

  const rowView = useCallback((r: TableRow): { kind: "skipped" | "total" | "off" | "checking" | ServerRow["status"]; problem?: Problem } => {
    if (collectionForSection(r.section) === null) return { kind: "skipped" };
    if (!(overrides[r.index] ?? !r.total)) return { kind: r.total ? "total" : "off" };
    const server = preview.rows.get(r.line);
    return server ? { kind: server.status, problem: server.problem } : { kind: "checking" };
  }, [collectionForSection, overrides, preview.rows]);

  const offCount = useMemo(
    () => (layout ? layout.items.filter((i) => i.kind === "row" && ["skipped", "total", "off"].includes(rowView(i).kind)).length : 0),
    [layout, rowView],
  );
  const toImport = preview.state === "ready" ? preview.counts.new + (dupMode === "create" ? preview.counts.duplicate : 0) : 0;
  const mappedColumns = useMemo(() => targets.map((tg, i) => (tg.kind === "none" ? -1 : i)).filter((i) => i >= 0), [targets]);

  const fieldLabel = (field: string): string => (isFixedKey(field) ? ti.fixed[field] : field);
  const problemText = (p: Problem): string => fill(ti.problems[p.code], { field: fieldLabel(p.field), value: p.value });

  async function runImport(): Promise<void> {
    if (!file || importing) return;
    setImporting(true);
    setImportError("");
    try {
      const res = await fetch("/api/import/table", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun: false, duplicates: dupMode, fields: plan.specs, sectionFieldId: plan.sectionSpec, rows: requestRows }),
      });
      if (!res.ok) {
        setImportError(await errorText(res, ti.errServer));
        return;
      }
      const result = parseDone(await res.json());
      if (!result) setImportError(ti.errServer);
      else setDone(result);
    } catch {
      setImportError(ti.errServer);
    } finally {
      setImporting(false);
    }
  }

  function startOver(): void {
    setFile(null);
    setDone(null);
    setPreview(IDLE);
    setTargets([]);
    setOverrides({});
  }

  const conflictText = plan.conflict
    ? plan.conflict.code === "sameField" ? fill(ti.conflictSameField, { name: plan.conflict.name })
      : plan.conflict.code === "noName" ? ti.conflictFieldName
        : ti.noTitleColumn
    : "";

  const selectCls = "retro-field w-full";
  const secondaryBtn = "retro-btn rounded-md border border-border px-4 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition disabled:opacity-50";
  const primaryBtn = "retro-btn rounded-md bg-primary px-5 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider hover:opacity-90 transition disabled:opacity-50";

  const header = (
    <div>
      {/* Back to where the import was started: the tab "Daten" since 1.22. */}
      <Link href="/profile?tab=daten" className="text-xs text-muted-foreground hover:text-primary-text-strong">{ti.back}</Link>
      <h2 className="mt-2 font-heading text-xs text-primary-text-strong neon-glow uppercase tracking-widest">{ti.title}</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{ti.subtitle}</p>
    </div>
  );

  if (loadError && !collections?.length) {
    return <div className="space-y-6">{header}<p role="alert" className="text-sm text-destructive-text">{loadError}</p></div>;
  }

  if (done) {
    return (
      <div className="space-y-6">
        {header}
        <CardPanel as="section" title={ti.doneTitle} level={3} bodyClassName="space-y-3">
          <ul className="space-y-1 text-sm text-foreground">
            <li>{done.created === 1 ? ti.doneCreatedOne : fill(ti.doneCreated, { n: done.created })}</li>
            {done.skippedDuplicates > 0 && <li>{fill(ti.doneSkipped, { n: done.skippedDuplicates })}</li>}
            {done.errors > 0 && <li>{fill(ti.doneErrors, { n: done.errors })}</li>}
            {done.createdFields > 0 && <li>{fill(ti.doneFields, { n: done.createdFields })}</li>}
            {done.newListValues > 0 && <li>{fill(ti.doneListValues, { n: done.newListValues })}</li>}
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            {done.collections.map((c) => (
              <Link key={c.id} href={`/collection/${c.id}`} className={`${secondaryBtn} inline-flex items-center`}>{fill(ti.doneOpen, { name: c.name })}</Link>
            ))}
            <button type="button" className={secondaryBtn} onClick={startOver}>{ti.doneAgain}</button>
          </div>
        </CardPanel>
      </div>
    );
  }

  if (!file || !layout) {
    return (
      <div className="space-y-6">
        {header}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`rounded-xl border border-dashed p-8 text-center ${dragging ? "border-primary bg-primary/5" : "border-border bg-card"}`}
        >
          <button type="button" className={primaryBtn} onClick={() => fileInput.current?.click()} disabled={!collections}>{ti.chooseFile}</button>
          <input ref={fileInput} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" className="hidden" onChange={onPick} aria-label={ti.chooseFile} />
          <p className="mt-3 text-xs text-muted-foreground">{ti.limits}</p>
          {fileError && <p role="alert" className="mt-3 text-sm text-destructive-text">{fileError}</p>}
        </div>
      </div>
    );
  }

  const parsed = file.parsed;
  const headerChoices: number[] = [];
  for (let i = 0; i < Math.min(parsed.rows.length, 30) && headerChoices.length < HEADER_CHOICES; i += 1) {
    if (parsed.rows[i].some((c) => c.trim() !== "")) headerChoices.push(i);
  }
  if (!headerChoices.includes(headerIndex)) headerChoices.push(headerIndex);
  const delimiterName = parsed.delimiter === ";" ? ti.delimiters.semicolon : parsed.delimiter === "," ? ti.delimiters.comma : ti.delimiters.tab;
  const firstDataRow = layout.items.find((i): i is TableRow => i.kind === "row");
  const sampleRows = layout.items.filter((i): i is TableRow => i.kind === "row" && !i.total).slice(0, SAMPLE_ROW_LIMIT);
  const sample = (col: number): string => sampleRows.map((r) => r.cells[col] ?? "").find((v) => v.trim() !== "") ?? firstDataRow?.cells[col] ?? "";

  // Preview rows: headings and rows in file order, cut at SHOWN_ROWS.
  const visible = layout.items.filter((item) => {
    if (!onlyProblems) return true;
    if (item.kind === "section") return false;
    const v = rowView(item).kind;
    return v === "error" || v === "duplicate";
  });
  const shown = visible.slice(0, SHOWN_ROWS);

  const statusCell = (r: TableRow): ReactNode => {
    const v = rowView(r);
    switch (v.kind) {
      case "error":
        return <><Chip tone="err">⚠ {fill(ti.errorLine, { line: r.line })}</Chip><div className="whitespace-normal text-[11.5px] text-foreground">{v.problem ? problemText(v.problem) : ""}{ti.notImportedSuffix}</div></>;
      case "duplicate":
        return <><Chip tone="dup">{ti.statusDuplicate}</Chip><div className="whitespace-normal text-[11.5px] text-muted-foreground">{dupMode === "create" ? ti.dupWillCreate : ti.dupWillSkip}</div></>;
      case "total":
        return <><Chip tone="off">{ti.statusTotal}</Chip><div className="whitespace-normal text-[11.5px] text-muted-foreground">{ti.totalOff}</div></>;
      case "off":
        return <Chip tone="off">{ti.statusOff}</Chip>;
      case "skipped":
        return <Chip tone="off">{ti.statusSectionSkipped}</Chip>;
      case "checking":
        return <span className="text-[11.5px] text-muted-foreground">{ti.statusChecking}</span>;
      default: {
        const name = collections?.find((c) => c.id === collectionForSection(r.section))?.name ?? "";
        return <span className="flex items-center gap-2"><Chip tone="new">{ti.statusNew}</Chip><span className="text-[11.5px] text-muted-foreground">{name}</span></span>;
      }
    }
  };
  const canToggle = (r: TableRow): boolean => {
    const v = rowView(r).kind;
    return v === "new" || v === "off" || v === "total" || v === "checking" || (v === "duplicate" && dupMode === "create");
  };

  return (
    <div className="space-y-6">
      {header}

      <section className="space-y-4 rounded-xl border border-border bg-card p-5" aria-label={ti.title}>
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">CSV</div>
            <div className="text-sm text-foreground break-all">{fill(ti.fileInfo, { name: file.name, rows: parsed.rows.length })}</div>
          </div>
          <label className="min-w-[12rem] space-y-1">
            <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">{ti.targetCollection}</span>
            <select className={selectCls} value={baseId} onChange={(e) => setBaseId(e.target.value)}>
              {collections?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="min-w-[12rem] space-y-1">
            <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">{ti.headerRow}</span>
            <select className={selectCls} value={headerIndex} onChange={(e) => changeHeader(Number(e.target.value))}>
              {headerChoices.map((i) => (
                <option key={i} value={i}>
                  {fill(ti.headerOption, { line: parsed.lines[i], preview: `${parsed.rows[i].filter((c) => c.trim() !== "").slice(0, 3).join(", ")} …` })}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={secondaryBtn} onClick={startOver}>{ti.chooseFile}</button>
        </div>
        <p className="text-xs text-muted-foreground">
          {fill(ti.detected, { delimiter: delimiterName, columns: parsed.width, encoding: ti.encodings[file.encoding], line: parsed.lines[headerIndex] })}
        </p>

        <label className="flex items-center gap-2 text-xs text-foreground">
          <input type="checkbox" checked={sectionRows} onChange={(e) => changeSections(e.target.checked)} className="accent-primary" />
          {ti.sectionsToggle}
        </label>

        {hasSections && (
          <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3">
            <div>
              <div className="text-sm font-medium text-foreground">{ti.sectionsTitle}</div>
              <p className="text-xs text-muted-foreground">{ti.sectionsHint}</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-[12rem] space-y-1">
                <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">{ti.sectionStoredIn}</span>
                <select
                  className={selectCls}
                  value={sectionTarget.kind === "custom" ? `custom:${sectionTarget.fieldKey}` : sectionTarget.kind}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === "none") setSectionTarget({ kind: "none" });
                    else if (v === "new") setSectionTarget({ kind: "new", name: sectionTarget.kind === "new" ? sectionTarget.name : DEFAULT_SECTION_FIELD });
                    else {
                      const f = base?.fields.find((x) => `custom:${x.fieldKey}` === v);
                      if (f) setSectionTarget({ kind: "custom", fieldKey: f.fieldKey, name: f.name, type: f.fieldType });
                    }
                  }}
                >
                  <option value="none">{ti.sectionNone}</option>
                  <option value="new">{fill(ti.newField, { name: sectionTarget.kind === "new" ? sectionTarget.name : DEFAULT_SECTION_FIELD })}</option>
                  {base && base.fields.length > 0 && (
                    <optgroup label={ti.groupCustom}>
                      {base.fields.map((f) => <option key={f.fieldKey} value={`custom:${f.fieldKey}`}>{f.name}</option>)}
                    </optgroup>
                  )}
                </select>
              </label>
              {sectionTarget.kind === "new" && (
                <label className="min-w-[10rem] space-y-1">
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">{ti.newFieldName}</span>
                  <input className={selectCls} value={sectionTarget.name} maxLength={100} onChange={(e) => setSectionTarget({ kind: "new", name: e.target.value })} />
                </label>
              )}
            </div>
            <div className="grid max-w-xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
              {layout.sections.map((name) => (
                <div key={name} className="contents">
                  <span className="font-mono text-xs font-semibold text-foreground">{name}</span>
                  <select
                    aria-label={`${ti.sectionsTitle}: ${name}`}
                    className={selectCls}
                    value={collectionForSection(name) ?? SKIP_SECTION}
                    onChange={(e) => setSectionChoice((prev) => ({ ...prev, [name]: e.target.value }))}
                  >
                    {collections?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    <option value={SKIP_SECTION}>{ti.sectionSkip}</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <CardPanel as="section" title={ti.columnsTitle} level={3} bodyClassName="space-y-3">
        <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.8fr)] sm:items-start">
          <div className="hidden text-[10px] uppercase tracking-wider text-muted-foreground sm:block">{ti.colName}</div>
          <div className="hidden text-[10px] uppercase tracking-wider text-muted-foreground sm:block">{ti.colSample}</div>
          <div className="hidden text-[10px] uppercase tracking-wider text-muted-foreground sm:block">{ti.colTarget}</div>
          {targets.map((tg, i) => {
            const name = headers[i] !== "" ? headers[i] : columnFallback(i);
            return (
              <div key={i} className="contents">
                <div className="mt-2 truncate text-sm font-semibold text-foreground sm:mt-2">{name}</div>
                <div className="truncate text-xs text-muted-foreground sm:pt-2">{sample(i) || <span className="italic">{ti.empty}</span>}</div>
                <div className="space-y-1">
                  <select aria-label={`${name} → ${ti.colTarget}`} className={selectCls} value={targetValue(tg)} onChange={(e) => changeTarget(i, e.target.value)}>
                    <option value="">{ti.notImported}</option>
                    <optgroup label={ti.groupNew}>
                      <option value="new">{fill(ti.newField, { name: tg.kind === "new" ? tg.name : name })}</option>
                    </optgroup>
                    <optgroup label={ti.groupFixed}>
                      {FIXED_KEYS.map((k: FixedKey) => <option key={k} value={`fixed:${k}`}>{ti.fixed[k]}</option>)}
                    </optgroup>
                    {base && base.fields.length > 0 && (
                      <optgroup label={ti.groupCustom}>
                        {base.fields.map((f) => <option key={f.fieldKey} value={`custom:${f.fieldKey}`}>{f.name}</option>)}
                      </optgroup>
                    )}
                  </select>
                  {tg.kind === "new" && (
                    <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
                      <input aria-label={ti.newFieldName} className="retro-field w-full min-w-0" value={tg.name} maxLength={100} onChange={(e) => patchNew(i, { name: e.target.value })} />
                      <select aria-label={ti.newFieldType} className="retro-field w-full" value={tg.type} onChange={(e) => patchNew(i, { type: e.target.value as FieldValueType })}>
                        {(["TEXT", "NUMBER", "DATE"] as const).map((k) => <option key={k} value={k}>{ti.fieldTypes[k]}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardPanel>

      <CardPanel as="section" title={ti.previewTitle} level={3} bodyClassName="space-y-3">

        <div className="flex flex-wrap gap-2" aria-live="polite">
          <Chip tone="new">{fill(ti.chipNew, { n: preview.counts.new })}</Chip>
          <Chip tone="dup">{fill(ti.chipDuplicate, { n: preview.counts.duplicate })}</Chip>
          <Chip tone="err">{fill(ti.chipError, { n: preview.counts.error })}</Chip>
          <Chip tone="off">{fill(ti.chipOff, { n: offCount })}</Chip>
        </div>
        <p className="text-xs text-muted-foreground">
          {fill(ti.notRead, { before: layout.beforeHeader, empty: layout.empty })}
          {layout.sections.length > 0 && ` · ${fill(ti.sectionsFound, { count: layout.sections.length, names: layout.sections.join(", ") })}`}
        </p>

        {conflictText && <p role="alert" className="rounded-md bg-status-warn/15 px-3 py-2 text-xs text-status-warn-text">{conflictText}</p>}
        {preview.state === "error" && <p role="alert" className="text-xs text-destructive-text">{preview.message}</p>}
        {preview.newFields.length > 0 && (
          <div className="space-y-1 rounded-md bg-status-warn/15 px-3 py-2 text-xs text-foreground">
            {preview.newFields.map((n) => {
              const count = requestRows.filter((r) => r.collectionId === n.collectionId).length;
              return (
                <p key={n.collectionId}>
                  {fill(count === 1 ? ti.createsFieldsOne : ti.createsFields, { fields: n.names.length, collection: n.collectionName, count })}
                </p>
              );
            })}
            {preview.newFields.length > 1 && <p className="text-muted-foreground">{ti.createsFieldsHint}</p>}
          </div>
        )}

        <label className="flex items-center gap-2 text-xs text-foreground">
          <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="accent-primary" />
          {ti.onlyProblems}
        </label>

        <div className="max-h-[640px] overflow-auto rounded-lg border border-l-[3px] border-border border-l-primary">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="sticky top-0 z-10 h-[34px] w-8 border-b border-primary bg-sidebar px-2 py-0" />
                <th className="sticky top-0 z-10 h-[34px] min-w-[16rem] border-b border-primary bg-sidebar px-2 py-0 text-left font-medium text-muted-foreground">{ti.colStatus}</th>
                <th className="sticky top-0 z-10 h-[34px] border-b border-primary bg-sidebar px-2 py-0 text-left font-medium text-muted-foreground">{ti.colLine}</th>
                {mappedColumns.map((i) => {
                  const tg = targets[i];
                  const label = tg.kind === "fixed" ? ti.fixed[tg.key] : tg.kind === "none" ? "" : tg.name;
                  return <th key={i} className="sticky top-0 z-10 h-[34px] whitespace-nowrap border-b border-primary bg-sidebar px-2 py-0 text-left font-medium text-muted-foreground">{label}{tg.kind === "new" && <span className="ml-1 text-[10px] font-normal text-primary-text">{ti.statusNew}</span>}</th>;
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map((item) => {
                if (item.kind === "section") {
                  const target = collections?.find((c) => c.id === collectionForSection(item.name))?.name ?? ti.sectionSkip;
                  const sectionFieldName = sectionTarget.kind === "none" ? "" : sectionTarget.name;
                  const field = sectionFieldName === "" || collectionForSection(item.name) === null ? "" : fill(ti.sectionRowField, { field: sectionFieldName, name: item.name });
                  return (
                    <tr key={`s${item.index}`}>
                      <td colSpan={mappedColumns.length + 3} className="bg-primary/10 px-2 py-1.5 font-semibold text-primary-text-strong">
                        {fill(ti.sectionRow, { name: item.name, collection: target })}{field}
                      </td>
                    </tr>
                  );
                }
                const v = rowView(item);
                const tone = v.kind === "error" ? "bg-destructive/10" : v.kind === "duplicate" ? "bg-status-warn/10" : "";
                const dim = v.kind === "off" || v.kind === "total" || v.kind === "skipped" || (v.kind === "duplicate" && dupMode === "skip") ? "opacity-55" : "";
                return (
                  <tr key={`r${item.index}`} className={`border-t border-border ${tone}`}>
                    <td className="px-2 py-1.5 align-top">
                      {canToggle(item) && (
                        <input
                          type="checkbox"
                          className="accent-primary"
                          aria-label={fill(ti.errorLine, { line: item.line })}
                          checked={overrides[item.index] ?? !item.total}
                          onChange={(e) => setOverrides((prev) => ({ ...prev, [item.index]: e.target.checked }))}
                        />
                      )}
                    </td>
                    <td className="px-2 py-1.5 align-top">{statusCell(item)}</td>
                    <td className={`px-2 py-1.5 align-top text-muted-foreground ${dim}`}>{item.line}</td>
                    {mappedColumns.map((i) => (
                      <td key={i} className={`whitespace-nowrap px-2 py-1.5 align-top ${dim}`}>
                        {(item.cells[i] ?? "").trim() !== "" ? item.cells[i] : <span className="text-muted-foreground">{ti.empty}</span>}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {visible.length > SHOWN_ROWS && <p className="text-xs text-muted-foreground">{fill(ti.shownLimit, { shown: SHOWN_ROWS })}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs text-foreground">
            <input type="checkbox" checked={dupMode === "create"} onChange={(e) => setDupMode(e.target.checked ? "create" : "skip")} className="accent-primary" />
            {ti.dupToggle}
          </label>
          <div className="flex items-center gap-3">
            {importError && <span role="alert" className="text-xs text-destructive-text">{importError}</span>}
            <button type="button" className={primaryBtn} disabled={importing || preview.state !== "ready" || toImport === 0 || plan.conflict !== null} onClick={() => void runImport()}>
              {importing ? ti.importing : preview.state === "loading" ? ti.checking : toImport === 1 ? ti.importBtnOne : fill(ti.importBtn, { n: toImport })}
            </button>
          </div>
        </div>
      </CardPanel>
    </div>
  );
}
