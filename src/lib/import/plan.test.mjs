import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv } from "./csv.ts";
import { guessHeaderIndex, walkTable } from "./structure.ts";
import { buildRows, planFields, suggestMapping } from "./plan.ts";

const SHEET = [
  "Gaming;;;;;;Aktiv",
  ";;;;;;",
  "Name;Lagerort;Kaufdatum;Einkauf;Verkauft;Status;Leer",
  "PS5;;;;;;",
  "Konsole Alpha;Zuhause;11.01.2023;550,00 €;;Lager;",
  "Spiel Eins;Zuhause;09.01.2023;30,50 €;;Lager;",
  "PS4;;;;;;",
  "Konsole Beta;;24.04.2017;272,00 €;999,00 €;Verkauft;",
  "SUMME;;;852,50 €;999,00 €;;",
].join("\n");
const parsed = parseCsv(SHEET);
const header = guessHeaderIndex(parsed.rows);
const layout = walkTable(parsed, header, { sectionRows: true });
const headers = parsed.rows[header];
const mapping = suggestMapping(headers, layout, [], (i) => `Spalte ${i + 1}`);

test("the mapping follows names and values", () => {
  assert.deepEqual(mapping[0], { kind: "fixed", key: "title" });
  assert.deepEqual(mapping[1], { kind: "fixed", key: "location" });
  assert.deepEqual(mapping[2], { kind: "fixed", key: "purchaseDate" });
  assert.deepEqual(mapping[3], { kind: "fixed", key: "purchasePrice" });
  // Neither has a fixed home: new fields, typed from their values.
  assert.deepEqual(mapping[4], { kind: "new", name: "Verkauft", type: "NUMBER" });
  assert.deepEqual(mapping[5], { kind: "new", name: "Status", type: "TEXT" });
  // The column without a single value would only make an empty field.
  assert.deepEqual(mapping[6], { kind: "none" });
});

test("the total line does not decide a column's type", () => {
  // "SUMME;;;852,50 €" must not turn the text column into something else.
  assert.equal(mapping[5].type, "TEXT");
});

test("a column that matches a field the collection has uses it", () => {
  const m = suggestMapping(headers, layout, [{ fieldKey: "status", name: "Status", fieldType: "TEXT" }], (i) => `Spalte ${i + 1}`);
  assert.deepEqual(m[5], { kind: "custom", fieldKey: "status", name: "Status", type: "TEXT" });
});

test("fields to create, one spec per column and one for the section", () => {
  const plan = planFields(mapping, { kind: "new", name: "Plattform" });
  assert.equal(plan.conflict, null);
  assert.deepEqual(plan.specs.map((s) => s.fieldKey), ["verkauft", "status", "plattform"]);
  assert.deepEqual(plan.columnSpec, [null, null, null, null, "f0", "f1", null]);
  assert.equal(plan.sectionSpec, "f2");
});

test("two columns into one field are a conflict", () => {
  const targets = [
    { kind: "fixed", key: "title" },
    { kind: "new", name: "Datum", type: "DATE" },
    { kind: "new", name: "datum", type: "DATE" },
  ];
  assert.deepEqual(planFields(targets, { kind: "none" }).conflict, { code: "sameField", name: "datum" });
  // The section's field and a column's field are one field, too.
  const clash = planFields([{ kind: "fixed", key: "title" }, { kind: "new", name: "Plattform", type: "TEXT" }], { kind: "new", name: "plattform" });
  assert.equal(clash.conflict?.code, "sameField");
});

test("an unnamed new field and a missing title are conflicts", () => {
  assert.equal(planFields([{ kind: "fixed", key: "title" }, { kind: "new", name: "  ", type: "TEXT" }], { kind: "none" }).conflict?.code, "noName");
  assert.equal(planFields([{ kind: "fixed", key: "year" }], { kind: "none" }).conflict?.code, "noTitle");
});

test("rows go over as they stand, with their section and collection", () => {
  const plan = planFields(mapping, { kind: "new", name: "Plattform" });
  const rows = buildRows(layout, mapping, plan, (r) => !r.total, (section) => (section === "PS4" ? "c-other" : "c-base"));
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0], {
    line: 5,
    collectionId: "c-base",
    values: { title: "Konsole Alpha", location: "Zuhause", purchaseDate: "11.01.2023", purchasePrice: "550,00 €", f1: "Lager", f2: "PS5" },
  });
  assert.equal(rows[2].collectionId, "c-other");
  assert.equal(rows[2].values.f0, "999,00 €");
});

test("a skipped section sends no rows, a deselected row neither", () => {
  const plan = planFields(mapping, { kind: "none" });
  const noPs4 = buildRows(layout, mapping, plan, (r) => !r.total, (s) => (s === "PS4" ? null : "c"));
  assert.equal(noPs4.length, 2);
  const noFirst = buildRows(layout, mapping, plan, (r) => !r.total && r.cells[0] !== "Konsole Alpha", () => "c");
  assert.deepEqual(noFirst.map((r) => r.values.title), ["Spiel Eins", "Konsole Beta"]);
});

test("rows without a section send no section value", () => {
  const flat = parseCsv("Titel;Jahr\nA;1994\nB;1997\n");
  const l = walkTable(flat, 0, { sectionRows: true });
  const m = suggestMapping(flat.rows[0], l, [], (i) => `Spalte ${i + 1}`);
  const plan = planFields(m, { kind: "new", name: "Plattform" });
  const rows = buildRows(l, m, plan, () => true, () => "c");
  assert.deepEqual(rows[0].values, { title: "A", year: "1994" });
});
