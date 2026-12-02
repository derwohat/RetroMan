/**
 * What a spreadsheet export looks like around its data (1.16): a title line, a
 * row of group names, the real header somewhere below, headings that sit in
 * their own row ("PS5", "Switch") and apply to everything under them, empty
 * lines, and a total at the bottom. Reading that is this file's job; mapping
 * columns to fields is not.
 */

import { isTotalLabel, parseDateValue, parseDecimal } from "./convert.ts";
import type { ParsedCsv } from "./csv.ts";

/** The header is looked for in the first lines only; a title block is short. */
const HEADER_SEARCH_LINES = 30;

const isBlank = (cell: string | undefined): boolean => (cell ?? "").trim() === "";

function filledCells(row: readonly string[]): number {
  let n = 0;
  for (const c of row) if (!isBlank(c)) n += 1;
  return n;
}

/** A cell that reads like data (a number, a price, a date) is less likely to be a column name. */
function looksLikeValue(cell: string): boolean {
  const t = cell.trim();
  return t !== "" && (parseDecimal(t).ok || parseDateValue(t).ok);
}

/**
 * The record that is most likely the header, as an index into `rows` (0-based).
 * The header names every column, so it has more filled cells than anything
 * above it and, unlike a data row, almost no values among them. On a tie the
 * earlier line wins.
 */
export function guessHeaderIndex(rows: readonly (readonly string[])[]): number {
  let best = 0;
  let bestScore = Number.NEGATIVE_INFINITY;
  const limit = Math.min(rows.length, HEADER_SEARCH_LINES);
  for (let i = 0; i < limit; i += 1) {
    const row = rows[i];
    const filled = filledCells(row);
    if (filled === 0) continue;
    const values = row.filter((c) => looksLikeValue(c)).length;
    const score = filled - values * 2;
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  }
  return best;
}

export type TableRow = {
  kind: "row";
  /** Index into the parsed records. */
  index: number;
  /** Physical line in the file. */
  line: number;
  cells: string[];
  /** The heading above this row, "" when there was none. */
  section: string;
  /** A total line ("SUMME"); offered, but not selected. */
  total: boolean;
};

export type TableSection = { kind: "section"; index: number; line: number; name: string };
export type TableItem = TableRow | TableSection;

export type TableLayout = {
  items: TableItem[];
  /** Records above the header, which are never read. */
  beforeHeader: number;
  /** Empty records between and after the data, skipped without a word. */
  empty: number;
  /** Heading names in order of first appearance. */
  sections: string[];
};

export type WalkOptions = {
  /** Treat a row with one filled cell in the first column as a heading. */
  sectionRows: boolean;
};

/**
 * A heading is a row with exactly one filled cell, in the first column, that has
 * at least one row with more than one filled cell below it before the next
 * heading. The second condition is what keeps a list of bare titles (one cell
 * per row) from being read as nothing but headings: such a row stays an entry.
 * A lone title row between full rows can still look like a heading; the page
 * names every heading it found and lets the person switch the reading off.
 */
function isHeadingAt(rows: readonly (readonly string[])[], i: number): boolean {
  const row = rows[i];
  if (filledCells(row) !== 1 || isBlank(row[0]) || isTotalLabel(row[0])) return false;
  for (let j = i + 1; j < rows.length; j += 1) {
    const next = rows[j];
    const n = filledCells(next);
    if (n === 0) continue;
    return n > 1;
  }
  return false;
}

export function walkTable(parsed: ParsedCsv, headerIndex: number, options: WalkOptions): TableLayout {
  const { rows, lines } = parsed;
  const items: TableItem[] = [];
  const sections: string[] = [];
  let empty = 0;
  let current = "";

  for (let i = headerIndex + 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (filledCells(row) === 0) {
      empty += 1;
      continue;
    }
    if (options.sectionRows && isHeadingAt(rows, i)) {
      current = row[0].trim();
      if (!sections.includes(current)) sections.push(current);
      items.push({ kind: "section", index: i, line: lines[i], name: current });
      continue;
    }
    items.push({
      kind: "row",
      index: i,
      line: lines[i],
      cells: row,
      section: current,
      total: isTotalLabel(row[0] ?? ""),
    });
  }
  return { items, beforeHeader: Math.max(0, headerIndex), empty, sections };
}
