/**
 * A small CSV reader for the table import (1.16). No dependency on purpose:
 * what the import has to read is a spreadsheet export, and the cases that matter
 * are few and known — see csv.test.mjs.
 *
 * The reader runs in the browser (the file never has to travel to be shown in
 * the preview) and is also what the tests run in Node, so it uses nothing but
 * TextDecoder and plain strings.
 *
 * Security-relevant: the input is a file somebody else may have produced. The
 * limits below keep a hostile or broken file from freezing the tab or filling
 * memory; the server applies its own limits again and never trusts these.
 */

/** Same ceiling as the server accepts for a whole import request. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
/** Records read, empty lines included; a spreadsheet pads with thousands of them. */
export const MAX_RECORDS = 50_000;
export const MAX_COLUMNS = 100;

export type CsvErrorCode = "too_large" | "too_many_records" | "too_many_columns";

export class CsvError extends Error {
  readonly code: CsvErrorCode;
  constructor(code: CsvErrorCode, message: string) {
    super(message);
    this.name = "CsvError";
    this.code = code;
  }
}

export type CsvEncoding = "utf-8" | "utf-16le" | "utf-16be" | "windows-1252";

export type DecodedCsv = { text: string; encoding: CsvEncoding; bom: boolean };

/**
 * UTF-8 first, Windows-1252 when the bytes are not valid UTF-8. German Excel
 * saves "CSV (Trennzeichen-getrennt)" in Windows-1252, so an "ü" would come out
 * as the replacement character if everything were read as UTF-8. A byte order
 * mark is honoured and removed, UTF-16 included (Excel's "Unicode Text").
 */
export function decodeCsv(bytes: Uint8Array): DecodedCsv {
  if (bytes.length > MAX_FILE_BYTES) {
    throw new CsvError("too_large", "The file is larger than 5 MB.");
  }
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { text: new TextDecoder("utf-8").decode(bytes.subarray(3)), encoding: "utf-8", bom: true };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: new TextDecoder("utf-16le").decode(bytes.subarray(2)), encoding: "utf-16le", bom: true };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: new TextDecoder("utf-16be").decode(bytes.subarray(2)), encoding: "utf-16be", bom: true };
  }
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), encoding: "utf-8", bom: false };
  } catch {
    // Invalid UTF-8 is the signature of a Windows-1252 file, not an error.
    return { text: new TextDecoder("windows-1252").decode(bytes), encoding: "windows-1252", bom: false };
  }
}

export const DELIMITERS = [";", ",", "\t"] as const;
export type Delimiter = (typeof DELIMITERS)[number];

export type ParsedCsv = {
  /** Every record, empty ones included; cells are not trimmed. */
  rows: string[][];
  /** Physical line of the first character of each record (1-based), for messages. */
  lines: number[];
  delimiter: Delimiter;
  /** Widest record. */
  width: number;
};

type RawParse = { rows: string[][]; lines: number[] };

/**
 * RFC 4180 plus what spreadsheets do in practice: quoted cells may hold the
 * delimiter and line breaks, a doubled quote is a quote, CRLF / LF / CR all end
 * a record. A trailing line break does not start another record.
 */
function parseWith(text: string, delimiter: string, maxRecords: number, stopAfter: number): RawParse {
  const rows: string[][] = [];
  const lines: number[] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let line = 1;
  let startLine = 1;
  let atRecordStart = true;
  let i = 0;
  const n = text.length;

  const endRecord = (): void => {
    row.push(cell);
    cell = "";
    rows.push(row);
    lines.push(startLine);
    if (rows.length > maxRecords) {
      throw new CsvError("too_many_records", "The file has too many lines.");
    }
    row = [];
    atRecordStart = true;
  };

  while (i < n) {
    if (stopAfter > 0 && rows.length >= stopAfter) return { rows, lines };
    const ch = text[i];
    if (atRecordStart) {
      startLine = line;
      atRecordStart = false;
    }
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      if (ch === "\n") line += 1;
      else if (ch === "\r" && text[i + 1] !== "\n") line += 1;
      cell += ch;
      i += 1;
      continue;
    }
    if (ch === '"' && cell === "") {
      inQuotes = true;
      i += 1;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
      i += 1;
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      i += 1;
      line += 1;
      endRecord();
    } else {
      cell += ch;
      i += 1;
    }
  }
  // The last record has no line break; an empty tail is not a record.
  if (!atRecordStart || cell !== "" || row.length > 0) {
    endRecord();
  }
  return { rows, lines };
}

/** How well a delimiter explains the first records: many columns, the same count each time. */
function delimiterScore(text: string, delimiter: string): number {
  let sample: RawParse;
  try {
    sample = parseWith(text, delimiter, MAX_RECORDS, 60);
  } catch {
    return 0;
  }
  const widths = sample.rows.filter((r) => r.some((c) => c.trim() !== "")).map((r) => r.length);
  if (widths.length === 0) return 0;
  const counts = new Map<number, number>();
  for (const w of widths) counts.set(w, (counts.get(w) ?? 0) + 1);
  let modal = 1;
  let modalCount = 0;
  for (const [w, c] of counts) {
    if (c > modalCount || (c === modalCount && w > modal)) {
      modal = w;
      modalCount = c;
    }
  }
  if (modal < 2) return 0;
  return (modalCount / widths.length) * modal;
}

export function detectDelimiter(text: string): Delimiter {
  let best: Delimiter = ";";
  let bestScore = 0;
  for (const d of DELIMITERS) {
    const score = delimiterScore(text, d);
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  }
  // A file with one column has no delimiter to find; any of them reads it alike.
  return best;
}

/**
 * @throws CsvError when a limit is exceeded
 */
export function parseCsv(text: string, delimiter?: Delimiter): ParsedCsv {
  const chosen = delimiter ?? detectDelimiter(text);
  const { rows, lines } = parseWith(text, chosen, MAX_RECORDS, 0);
  let width = 0;
  for (const r of rows) if (r.length > width) width = r.length;
  if (width > MAX_COLUMNS) {
    throw new CsvError("too_many_columns", "The file has more than 100 columns.");
  }
  return { rows, lines, delimiter: chosen, width };
}
