import test from "node:test";
import assert from "node:assert/strict";
import { CsvError, MAX_COLUMNS, decodeCsv, detectDelimiter, parseCsv } from "./csv.ts";

const bytes = (s) => new TextEncoder().encode(s);

test("semicolon, comma and tab are detected", () => {
  assert.equal(parseCsv("a;b;c\n1;2;3\n").delimiter, ";");
  assert.equal(parseCsv("a,b,c\n1,2,3\n").delimiter, ",");
  assert.equal(parseCsv("a\tb\tc\n1\t2\t3\n").delimiter, "\t");
});

test("a decimal comma does not make a semicolon file a comma file", () => {
  const text = "Name;Preis;Jahr\nPixel Quest;12,50;1994\nTurbo Racer;3,5;1997\n";
  const parsed = parseCsv(text);
  assert.equal(parsed.delimiter, ";");
  assert.deepEqual(parsed.rows[1], ["Pixel Quest", "12,50", "1994"]);
});

test("quoted cells hold the delimiter, doubled quotes and line breaks", () => {
  const parsed = parseCsv('a;b\n"x;y";"say ""hi"""\n"two\nlines";z\n');
  assert.deepEqual(parsed.rows, [["a", "b"], ["x;y", 'say "hi"'], ["two\nlines", "z"]]);
});

test("CRLF, LF and CR end a record; a trailing line break adds nothing", () => {
  assert.equal(parseCsv("a;b\r\n1;2\r\n").rows.length, 2);
  assert.equal(parseCsv("a;b\n1;2\n").rows.length, 2);
  assert.equal(parseCsv("a;b\r1;2\r").rows.length, 2);
  assert.equal(parseCsv("a;b\n1;2").rows.length, 2);
});

test("lines are counted physically, a quoted line break included", () => {
  const parsed = parseCsv('a;b\n"x\ny";1\nlast;2\n');
  assert.deepEqual(parsed.lines, [1, 2, 4]);
});

test("empty records are kept, with their cells", () => {
  const parsed = parseCsv("a;b;c\n;;\n\n1;2;3\n");
  assert.equal(parsed.rows.length, 4);
  assert.deepEqual(parsed.rows[1], ["", "", ""]);
  assert.deepEqual(parsed.rows[2], [""]);
});

test("a quote inside an unquoted cell is just a character", () => {
  assert.deepEqual(parseCsv('5" disc;x\n').rows[0], ['5" disc', "x"]);
});

test("a byte order mark is removed", () => {
  const withBom = new Uint8Array([0xef, 0xbb, 0xbf, ...bytes("Name;Jahr\nA;1\n")]);
  const decoded = decodeCsv(withBom);
  assert.equal(decoded.encoding, "utf-8");
  assert.equal(decoded.bom, true);
  assert.equal(parseCsv(decoded.text).rows[0][0], "Name");
});

test("UTF-8 is read as UTF-8", () => {
  const decoded = decodeCsv(bytes("Größe;Café\n"));
  assert.equal(decoded.encoding, "utf-8");
  assert.equal(decoded.text, "Größe;Café\n");
});

test("invalid UTF-8 falls back to Windows-1252", () => {
  // "Größe;Zürich" as Windows-1252: ö = F6, ß = DF, ü = FC.
  const latin = new Uint8Array([0x47, 0x72, 0xf6, 0xdf, 0x65, 0x3b, 0x5a, 0xfc, 0x72, 0x69, 0x63, 0x68, 0x0a]);
  const decoded = decodeCsv(latin);
  assert.equal(decoded.encoding, "windows-1252");
  assert.equal(decoded.text, "Größe;Zürich\n");
});

test("UTF-16 with a byte order mark is read", () => {
  const le = new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0x3b, 0x00, 0x42, 0x00, 0x0a, 0x00]);
  const decoded = decodeCsv(le);
  assert.equal(decoded.encoding, "utf-16le");
  assert.equal(decoded.text, "A;B\n");
});

test("a file over 5 MB is refused before it is read", () => {
  assert.throws(() => decodeCsv(new Uint8Array(5 * 1024 * 1024 + 1)), (e) => e instanceof CsvError && e.code === "too_large");
});

test("more than 100 columns is refused", () => {
  const wide = Array.from({ length: MAX_COLUMNS + 1 }, (_, i) => `c${i}`).join(";");
  assert.throws(() => parseCsv(`${wide}\n`), (e) => e instanceof CsvError && e.code === "too_many_columns");
});

test("a single column has a delimiter and reads fine", () => {
  const parsed = parseCsv("Titel\nA\nB\n");
  assert.equal(parsed.width, 1);
  assert.equal(parsed.rows.length, 3);
  assert.ok([";", ",", "\t"].includes(detectDelimiter("Titel\nA\nB\n")));
});
