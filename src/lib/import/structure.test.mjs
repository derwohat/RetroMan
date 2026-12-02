import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv } from "./csv.ts";
import { guessHeaderIndex, walkTable } from "./structure.ts";
import { suggestFixed } from "./fields.ts";
import { interpretRow } from "./rows.ts";

// The shape of a collector's own spreadsheet: a title line with a legend, a row
// of group names, the real header on line 4, headings that stand alone ("PS5"),
// padding lines, a sold device and a total at the bottom. Invented content.
const SHEET = [
  "Gaming;;;;;;Aktiv;Verkauft;Lager",
  ";;;;;;;;",
  "PRODUKT;;EINKAUF;;;;VERKAUF;;",
  "Name;Lagerort;Kaufdatum;Einkauf;Shop;Verkauft;Status;Datum;UVP",
  ";;;;;;;;",
  "PS5;;;;;;;;",
  "Konsole Alpha;Zuhause;11.01.2023;550,00 €;Markt online;;Lager;;549,00 €",
  "Spiel Eins;Zuhause;09.01.2023;30,50 €;Versand;;Lager;;30,50 €",
  "Spiel Eins;Zuhause;09.01.2023;30,50 €;Versand;;Lager;;30,50 €",
  ";;;;;;;;",
  ";;;;;;;;",
  "PS4;;;;;;;;",
  "Konsole Beta - verkauft;;24.04.2017;272,00 €;Versand;999,00 €;Verkauft;10.01.2023;",
  "Spiel Zwei;Zuhause;09.01.2023;1.999,00 €;Versand;;Lager;;33,00 €",
  "Bücher;;;;;;;;",
  "Lösungsbuch;Zuhause;14.09.2026;29,99 €;Versand;;Lager;;",
  "SUMME;;;10.224,79 €;;2.689,00 €;;;",
].join("\n");

const parsed = parseCsv(SHEET);

test("the header is found below the title block", () => {
  assert.equal(guessHeaderIndex(parsed.rows), 3);
  assert.equal(parsed.rows[3][0], "Name");
});

test("a plain table has its header on the first line", () => {
  const flat = parseCsv("Titel;Jahr;Preis\nA;1994;12,50\nB;1997;3,00\n");
  assert.equal(guessHeaderIndex(flat.rows), 0);
});

test("headings apply to the rows below, empty lines are skipped, the total is marked", () => {
  const layout = walkTable(parsed, 3, { sectionRows: true });
  assert.deepEqual(layout.sections, ["PS5", "PS4", "Bücher"]);
  assert.equal(layout.beforeHeader, 3);
  assert.equal(layout.empty, 3);
  const rows = layout.items.filter((i) => i.kind === "row");
  assert.equal(rows.length, 7);
  assert.deepEqual(rows.map((r) => r.section), ["PS5", "PS5", "PS5", "PS4", "PS4", "Bücher", "Bücher"]);
  assert.equal(rows.filter((r) => r.total).length, 1);
  assert.equal(rows[6].cells[0], "SUMME");
  // The physical line of the first data row.
  assert.equal(rows[0].line, 7);
});

test("the same rows twice stay two rows, nothing merges them", () => {
  const layout = walkTable(parsed, 3, { sectionRows: true });
  const same = layout.items.filter((i) => i.kind === "row" && i.cells[0] === "Spiel Eins");
  assert.equal(same.length, 2);
});

test("with headings switched off every filled line is an entry", () => {
  const layout = walkTable(parsed, 3, { sectionRows: false });
  assert.deepEqual(layout.sections, []);
  assert.equal(layout.items.filter((i) => i.kind === "row").length, 10);
});

test("a list of bare titles is not read as headings", () => {
  const list = parseCsv("Titel;Jahr\nPixel Quest;\nTurbo Racer;\nSpace Courier;\n");
  const layout = walkTable(list, 0, { sectionRows: true });
  assert.deepEqual(layout.sections, []);
  assert.equal(layout.items.length, 3);
});

test("a last title-only line after full rows stays an entry", () => {
  const t = parseCsv("Titel;Jahr\nA;1994\nB;1997\nC;\n");
  const layout = walkTable(t, 0, { sectionRows: true });
  assert.deepEqual(layout.sections, []);
  assert.equal(layout.items.length, 3);
});

test("a column name is only suggested when the values fit it", () => {
  assert.equal(suggestFixed("Name", ["Konsole Alpha"]), "title");
  assert.equal(suggestFixed("Kaufdatum", ["11.01.2023", ""]), "purchaseDate");
  assert.equal(suggestFixed("Einkauf", ["550,00 €", "30,50 €"]), "purchasePrice");
  assert.equal(suggestFixed("Preis (€)", ["12,50"]), "purchasePrice");
  assert.equal(suggestFixed("Lagerort", ["Zuhause"]), "location");
  assert.equal(suggestFixed("Shop", ["Versand"]), "store");
  // The collector's "Status" (Lager, Verkauft) is the status of the sale (1.19), not RetroMan's CIB / sealed.
  assert.equal(suggestFixed("Status", ["Lager", "Verkauft"]), "saleStatus");
  assert.equal(suggestFixed("Status", ["CIB", "Versiegelt"]), "itemStatus");
  assert.equal(suggestFixed("Status", ["Lager", "CIB"]), null);   // mixed: neither reading fits
  // "Verkauft" is the sale price in that sheet: the name only counts because the values are numbers.
  assert.equal(suggestFixed("Verkauft", ["999,00 €", "320,00 €"]), "soldPrice");
  assert.equal(suggestFixed("Verkauft", ["ja", "nein"]), null);
  assert.equal(suggestFixed("Verkaufsdatum", ["10.01.2023"]), "soldDate");
  // A bare "Datum" is not guessed: it could be any date.
  assert.equal(suggestFixed("Datum", ["10.01.2023"]), null);
  // The right name with values that do not convert is a coincidence.
  assert.equal(suggestFixed("Preis", ["kostenlos"]), null);
  assert.equal(suggestFixed("Jahr", ["19x1"]), null);
  assert.equal(suggestFixed("", ["x"]), null);
});

const FIELDS = new Map([
  ["f0", { id: "f0", name: "Plattform", type: "TEXT", options: [] }],
  ["f1", { id: "f1", name: "UVP", type: "NUMBER", options: [] }],
  ["f2", { id: "f2", name: "Lieferdatum", type: "DATE", options: [] }],
  ["f3", { id: "f3", name: "Größe", type: "SELECT", options: ["Klein", "Groß"] }],
]);

test("a row becomes a typed entry", () => {
  const r = interpretRow(
    { title: " Spiel Eins ", purchasePrice: "1.999,00 €", purchaseDate: "09.01.2023", store: "Versand", f0: "PS5", f1: "549,00 €", f2: "24.01.2023", f3: "klein" },
    FIELDS,
  );
  assert.equal(r.ok, true);
  assert.equal(r.title, "Spiel Eins");
  assert.equal(r.item.purchasePrice, 1999);
  assert.equal(r.item.purchaseDate, "2023-01-09");
  assert.equal(r.item.store, "Versand");
  assert.deepEqual(r.custom, [
    { fieldId: "f0", value: "PS5" },
    { fieldId: "f1", value: "549" },
    { fieldId: "f2", value: "2023-01-24" },
    { fieldId: "f3", value: "Klein" },
  ]);
});

test("every kind of bad cell names its field", () => {
  const code = (values) => {
    const r = interpretRow(values, FIELDS);
    return r.ok ? "ok" : `${r.problem.code}:${r.problem.field}`;
  };
  assert.equal(code({ title: "" }), "titleMissing:title");
  assert.equal(code({ title: "x".repeat(501) }), "tooLong:title");
  assert.equal(code({ title: "A", year: "19x1" }), "notYear:year");
  assert.equal(code({ title: "A", purchasePrice: "kostenlos" }), "notNumber:purchasePrice");
  assert.equal(code({ title: "A", purchasePrice: "-5" }), "negative:purchasePrice");
  assert.equal(code({ title: "A", purchasePrice: "1.000.000.000,00" }), "range:purchasePrice");
  assert.equal(code({ title: "A", purchaseDate: "31.02.2026" }), "notDate:purchaseDate");
  assert.equal(code({ title: "A", quantity: "0" }), "range:quantity");
  assert.equal(code({ title: "A", quantity: "2,5" }), "notInteger:quantity");
  assert.equal(code({ title: "A", condition: "Lager" }), "unknownCondition:condition");
  assert.equal(code({ title: "A", itemStatus: "Verkauft" }), "unknownStatus:itemStatus");
  assert.equal(code({ title: "A", isFavorite: "vielleicht" }), "notBool:isFavorite");
  assert.equal(code({ title: "A", f1: "24.01.2023" }), "notNumber:UVP");
  assert.equal(code({ title: "A", f2: "gestern" }), "notDate:Lieferdatum");
  assert.equal(code({ title: "A", f3: "Riesig" }), "optionUnknown:Größe");
});

test("only http and https cover addresses are kept", () => {
  assert.equal(interpretRow({ title: "A", coverUrl: "https://example.org/a.jpg" }, FIELDS).coverUrl, "https://example.org/a.jpg");
  for (const bad of ["javascript:alert(1)", "data:text/html;base64,AAAA", "file:///etc/passwd", "//example.org/a.jpg", "not a url"]) {
    const r = interpretRow({ title: "A", coverUrl: bad }, FIELDS);
    assert.equal(r.ok, false, bad);
    assert.equal(r.problem.code, "badUrl", bad);
  }
});

test("wishlist and favourite are read as yes or no", () => {
  const r = interpretRow({ title: "A", wishlist: "Ja", isFavorite: "nein" }, FIELDS);
  assert.equal(r.item.collectionStatus, "WISHLIST");
  assert.equal(r.item.isFavorite, false);
});

test("a wish list value that is not yes or no is refused, not guessed", () => {
  assert.equal(interpretRow({ title: "A", wishlist: "Wunsch" }, FIELDS).ok, false);
});

test("empty cells leave the entry bare", () => {
  const r = interpretRow({ title: "A", year: "", purchasePrice: " ", f1: "" }, FIELDS);
  assert.equal(r.ok, true);
  assert.deepEqual(r.item, {});
  assert.deepEqual(r.custom, []);
});

test("a row that is sold keeps its sale", () => {
  const r = interpretRow({ title: "Konsole", saleStatus: "Verkauft", soldPrice: "999,00 €", soldDate: "10.01.2023" }, FIELDS);
  assert.equal(r.ok, true);
  assert.equal(r.item.collectionStatus, "SOLD");
  assert.equal(r.item.soldPrice, 999);
  assert.equal(r.item.soldDate, "2023-01-10");
});

test("a price or day without a status makes the row sold", () => {
  const r = interpretRow({ title: "Konsole", soldPrice: "530" }, FIELDS);
  assert.equal(r.ok, true);
  assert.equal(r.item.collectionStatus, "SOLD");
});

test("Lager and Aktiv are still owned", () => {
  assert.equal(interpretRow({ title: "A", saleStatus: "Lager" }, FIELDS).item.collectionStatus, "OWNED");
  assert.equal(interpretRow({ title: "A", saleStatus: "Aktiv" }, FIELDS).item.collectionStatus, "OWNED");
  assert.equal(interpretRow({ title: "A", saleStatus: "Wunsch" }, FIELDS).item.collectionStatus, "WISHLIST");
});

test("sale data next to another status is refused, not dropped", () => {
  const r = interpretRow({ title: "A", saleStatus: "Lager", soldPrice: "10" }, FIELDS);
  assert.equal(r.ok, false);
  assert.equal(r.problem.code, "saleDataWithoutSold");
});

test("a status that is not a status is not guessed", () => {
  const r = interpretRow({ title: "A", saleStatus: "Bestellt" }, FIELDS);
  assert.equal(r.ok, false);
  assert.equal(r.problem.code, "unknownSaleStatus");
  assert.equal(interpretRow({ title: "A", soldPrice: "viel" }, FIELDS).problem.code, "notNumber");
  assert.equal(interpretRow({ title: "A", soldPrice: "-5" }, FIELDS).problem.code, "negative");
  assert.equal(interpretRow({ title: "A", soldDate: "31.02.2026" }, FIELDS).problem.code, "notDate");
});
