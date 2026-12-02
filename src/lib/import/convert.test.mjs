import test from "node:test";
import assert from "node:assert/strict";
import {
  fieldKeyFromName,
  guessFieldType,
  isTotalLabel,
  parseBoolean,
  parseCondition,
  parseDateValue,
  parseDecimal,
  parseInteger,
  parseItemStatus,
  parseYear,
} from "./convert.ts";

const value = (r) => (r.ok ? r.value : "INVALID");

test("decimals as German and English spreadsheets write them", () => {
  assert.equal(value(parseDecimal("12,50")), 12.5);
  assert.equal(value(parseDecimal("12.50")), 12.5);
  assert.equal(value(parseDecimal("550,00 €")), 550);
  assert.equal(value(parseDecimal("1.999,00 €")), 1999);
  assert.equal(value(parseDecimal("1,999.00")), 1999);
  assert.equal(value(parseDecimal("10.224,79 €")), 10224.79);
  assert.equal(value(parseDecimal("-3,5")), -3.5);
  assert.equal(value(parseDecimal("1.234.567,89")), 1234567.89);
  assert.equal(value(parseDecimal("EUR 9,99")), 9.99);
  assert.equal(value(parseDecimal("12 345,00")), 12345);
});

test("a dot with three digits after it is a thousands mark, 0.999 is not", () => {
  assert.equal(value(parseDecimal("1.999")), 1999);
  assert.equal(value(parseDecimal("0.999")), 1); // a decimal, rounded to cents
  assert.equal(value(parseDecimal("19.99")), 19.99);
});

test("more than two decimals are rounded to cents", () => {
  assert.equal(value(parseDecimal("1,005")), 1.01);
  assert.equal(value(parseDecimal("2,3456")), 2.35);
});

test("an empty cell is null, text is invalid", () => {
  assert.equal(parseDecimal("").ok && parseDecimal("").value, null);
  assert.equal(parseDecimal("  ").ok && parseDecimal("  ").value, null);
  assert.equal(parseDecimal("abc").ok, false);
  assert.equal(parseDecimal("12,5,5").ok, false);
  assert.equal(parseDecimal("1.99.9").ok, false);
  assert.equal(parseDecimal("-").ok, false);
  assert.equal(parseDecimal("24.01.2023").ok, false); // a date is not a price
});

test("whole numbers", () => {
  assert.equal(value(parseInteger("3")), 3);
  assert.equal(value(parseInteger("3,00")), 3);
  assert.equal(parseInteger("3,5").ok, false);
  assert.equal(value(parseYear("1994")), 1994);
  assert.equal(parseYear("19x1").ok, false);
  assert.equal(parseYear("500").ok, false);
  assert.equal(parseYear("3000").ok, false);
});

test("dates as day.month.year and as ISO", () => {
  assert.equal(value(parseDateValue("19.10.2026")), "2026-10-19");
  assert.equal(value(parseDateValue("1.2.2026")), "2026-02-01");
  assert.equal(value(parseDateValue("2026-10-19")), "2026-10-19");
  assert.equal(value(parseDateValue("2026/10/19")), "2026-10-19");
  assert.equal(value(parseDateValue("19.10.2026 00:00")), "2026-10-19");
  assert.equal(value(parseDateValue("2026-10-19T00:00:00Z")), "2026-10-19");
});

test("an impossible date is refused, 31 February does not roll over", () => {
  assert.equal(parseDateValue("31.02.2026").ok, false);
  assert.equal(parseDateValue("2026-13-01").ok, false);
  assert.equal(parseDateValue("00.10.2026").ok, false);
  assert.equal(parseDateValue("03/04/2026").ok, false); // March or April: not guessed
  assert.equal(parseDateValue("19.10.26").ok, false);
  assert.equal(parseDateValue("550,00 €").ok, false);
  assert.equal(parseDateValue("").ok && parseDateValue("").value, null);
});

test("yes and no in three languages", () => {
  for (const t of ["Ja", "ja", "yes", "TRUE", "wahr", "1", "x", "oui"]) assert.equal(value(parseBoolean(t)), true, t);
  for (const f of ["Nein", "no", "false", "falsch", "0", "non"]) assert.equal(value(parseBoolean(f)), false, f);
  assert.equal(parseBoolean("vielleicht").ok, false);
  assert.equal(parseBoolean("").ok && parseBoolean("").value, null);
});

test("condition and status words", () => {
  assert.equal(value(parseCondition("Sehr gut")), "VERY_GOOD");
  assert.equal(value(parseCondition("very_good")), "VERY_GOOD");
  assert.equal(value(parseCondition("Mint")), "MINT");
  assert.equal(value(parseCondition("gebraucht")), "USED");
  assert.equal(value(parseCondition("Schlecht")), "POOR");
  assert.equal(parseCondition("Lager").ok, false);
  assert.equal(value(parseItemStatus("CIB")), "CIB");
  assert.equal(value(parseItemStatus("Versiegelt")), "SEALED");
  assert.equal(value(parseItemStatus("geöffnet")), "OPENED");
  assert.equal(value(parseItemStatus("Bewertet")), "GRADED");
  // The collector's "Status" column does not fit RetroMan's status.
  assert.equal(parseItemStatus("Lager").ok, false);
  assert.equal(parseItemStatus("Verkauft").ok, false);
});

test("field keys from column names", () => {
  assert.equal(fieldKeyFromName("Lieferdatum"), "lieferdatum");
  assert.equal(fieldKeyFromName("Amazon/eBay"), "amazon_ebay");
  assert.equal(fieldKeyFromName("Überw."), "ueberw");
  assert.equal(fieldKeyFromName("UVP"), "uvp");
  assert.equal(fieldKeyFromName("2. Preis"), "f_2_preis");
  assert.equal(fieldKeyFromName("???"), "feld");
  assert.equal(fieldKeyFromName("x".repeat(80)).length, 50);
  for (const k of ["Datum", "Überw.", "Gewinn (€)", "Straße"]) assert.match(fieldKeyFromName(k), /^[a-z][a-z0-9_]{0,49}$/);
});

test("the type of a new field follows its values", () => {
  assert.equal(guessFieldType(["24.01.2023", "10.01.2023", ""]), "DATE");
  assert.equal(guessFieldType(["549,00 €", "30,50 €", ""]), "NUMBER");
  assert.equal(guessFieldType(["Lager", "Verkauft"]), "TEXT");
  assert.equal(guessFieldType(["", ""]), "TEXT");
  assert.equal(guessFieldType(["12", "Lager"]), "TEXT");
});

test("total lines are recognised", () => {
  for (const w of ["SUMME", "Summe", "Gesamt", "Total", "Summe:"]) assert.equal(isTotalLabel(w), true, w);
  assert.equal(isTotalLabel("Summerland"), false);
  assert.equal(isTotalLabel("Totally Accurate Battlegrounds"), false);
});
