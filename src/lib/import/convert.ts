/**
 * Turns the text of a table cell into the value RetroMan stores (1.16).
 *
 * One source for both sides: the browser uses it to suggest a column mapping
 * (a suggestion has to survive the real values, not only a matching name), the
 * server uses it as the authority when it checks every row again.
 *
 * A function here never throws. It answers `{ ok: false }` for a value it does
 * not understand, so the caller can name the cell, and `{ ok: true, value: null }`
 * for an empty cell.
 */

export type Converted<T> = { ok: true; value: T | null } | { ok: false };

const EMPTY: Converted<never> = { ok: true, value: null };
const INVALID: Converted<never> = { ok: false };

/** Currency marks and spaces (including the no-break space spreadsheets insert). */
const CURRENCY = /[€$£]|eur\b|usd\b|chf\b|gbp\b/gi;

/**
 * Decimal numbers as a German or an English spreadsheet writes them:
 * `12,50` · `12.50` · `1.999,00 €` · `1,999.00` · `-3,5`.
 *
 * A single dot followed by exactly three digits (`1.999`) is a thousands
 * separator, because that is what a German price looks like; `0.999` stays a
 * decimal. More than two decimals are rounded to cents, the column holds two.
 */
export function parseDecimal(raw: string): Converted<number> {
  let s = raw.replace(CURRENCY, "").replace(/[\s  ]/g, "");
  if (s === "") return EMPTY;
  let sign = 1;
  if (s.startsWith("-")) {
    sign = -1;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return INVALID;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  let intPart: string;
  let fracPart = "";

  if (lastComma >= 0 && lastDot >= 0) {
    // Both present: the one that comes last is the decimal mark.
    const decimalMark = lastComma > lastDot ? "," : ".";
    const thousands = decimalMark === "," ? "." : ",";
    const at = s.lastIndexOf(decimalMark);
    intPart = s.slice(0, at);
    fracPart = s.slice(at + 1);
    if (intPart.split(thousands).slice(1).some((g) => g.length !== 3)) return INVALID;
    intPart = intPart.split(thousands).join("");
    if (intPart.includes(decimalMark) || fracPart.includes(thousands)) return INVALID;
  } else if (lastComma >= 0 || lastDot >= 0) {
    const mark = lastComma >= 0 ? "," : ".";
    const parts = s.split(mark);
    if (parts.length > 2) {
      // 1.234.567 / 1,234,567: only thousands separators.
      if (parts.slice(1).some((g) => g.length !== 3)) return INVALID;
      intPart = parts.join("");
    } else {
      const [a, b] = parts;
      if (mark === "." && b.length === 3 && a !== "" && a !== "0" && /^\d{1,3}$/.test(a)) {
        intPart = a + b; // 1.999 → 1999
      } else {
        intPart = a;
        fracPart = b;
      }
    }
  } else {
    intPart = s;
  }

  if (intPart === "") intPart = "0";
  if (!/^\d+$/.test(intPart) || (fracPart !== "" && !/^\d+$/.test(fracPart))) return INVALID;
  // Shifted by the exponent instead of multiplied: 1.005 * 100 is 100.49999…,
  // "1.005e2" is exactly 100.5.
  const cents = Number(`${intPart}.${fracPart || "0"}e2`);
  if (!Number.isFinite(cents)) return INVALID;
  return { ok: true, value: (sign * Math.round(cents)) / 100 };
}

export function parseInteger(raw: string): Converted<number> {
  const s = raw.trim();
  if (s === "") return EMPTY;
  // "12", "12.0", "12,00" are whole numbers; "12,5" is not.
  const d = parseDecimal(s);
  if (!d.ok || d.value === null || !Number.isInteger(d.value)) return INVALID;
  return d;
}

const MIN_YEAR = 1000;
const MAX_YEAR = 2999;

/**
 * `19.10.2026` · `1.2.2026` · `2026-10-19` · `2026/10/19` · with a time of day
 * after it (`19.10.2026 00:00`, `2026-10-19T00:00:00`). Returns `YYYY-MM-DD`.
 * Day/month/year with slashes is refused: `03/04/2026` is March in one country
 * and April in another, and a wrong guess would be stored without a sign.
 * Built by hand, never through `new Date`, which rolls 31 February into March.
 */
export function parseDateValue(raw: string): Converted<string> {
  const s = raw.trim().replace(/[T\s]+\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/, "");
  if (s === "") return EMPTY;
  let y: number;
  let m: number;
  let d: number;
  const german = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (german) {
    d = Number(german[1]);
    m = Number(german[2]);
    y = Number(german[3]);
  } else if (iso) {
    y = Number(iso[1]);
    m = Number(iso[2]);
    d = Number(iso[3]);
  } else {
    return INVALID;
  }
  if (y < MIN_YEAR || y > MAX_YEAR || m < 1 || m > 12 || d < 1) return INVALID;
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return INVALID;
  const pad = (v: number, w: number): string => String(v).padStart(w, "0");
  return { ok: true, value: `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}` };
}

export function parseYear(raw: string): Converted<number> {
  const n = parseInteger(raw);
  if (!n.ok || n.value === null) return n;
  if (n.value < MIN_YEAR || n.value > MAX_YEAR) return INVALID;
  return n;
}

const TRUE_WORDS = new Set(["ja", "yes", "true", "wahr", "1", "x", "oui"]);
const FALSE_WORDS = new Set(["nein", "no", "false", "falsch", "0", "non"]);

export function parseBoolean(raw: string): Converted<boolean> {
  const s = raw.trim().toLowerCase();
  if (s === "") return EMPTY;
  if (TRUE_WORDS.has(s)) return { ok: true, value: true };
  if (FALSE_WORDS.has(s)) return { ok: true, value: false };
  return INVALID;
}

/** Lower case, accents kept, separators folded: "Sehr_Gut" and "sehr  gut" are one word. */
function word(raw: string): string {
  return raw.trim().toLowerCase().replace(/[_\-\s]+/g, " ");
}

const CONDITION_WORDS: Record<string, string> = {
  mint: "MINT", neuwertig: "MINT", "neu": "MINT", "comme neuf": "MINT", "neuf": "MINT",
  "very good": "VERY_GOOD", "sehr gut": "VERY_GOOD", "très bon": "VERY_GOOD", "tres bon": "VERY_GOOD",
  good: "GOOD", gut: "GOOD", bon: "GOOD",
  used: "USED", gebraucht: "USED", "occasion": "USED", "utilisé": "USED", "utilise": "USED",
  poor: "POOR", schlecht: "POOR", "mauvais": "POOR", "defekt": "POOR",
};

export function parseCondition(raw: string): Converted<string> {
  const w = word(raw);
  if (w === "") return EMPTY;
  const v = CONDITION_WORDS[w];
  return v ? { ok: true, value: v } : INVALID;
}

const ITEM_STATUS_WORDS: Record<string, string> = {
  cib: "CIB", "komplett": "CIB", "complet": "CIB",
  opened: "OPENED", "geöffnet": "OPENED", geoeffnet: "OPENED", offen: "OPENED", ouvert: "OPENED",
  sealed: "SEALED", versiegelt: "SEALED", ovp: "SEALED", "scellé": "SEALED", "scelle": "SEALED",
  graded: "GRADED", bewertet: "GRADED", "gradé": "GRADED", "grade": "GRADED",
};

export function parseItemStatus(raw: string): Converted<string> {
  const w = word(raw);
  if (w === "") return EMPTY;
  const v = ITEM_STATUS_WORDS[w];
  return v ? { ok: true, value: v } : INVALID;
}

/**
 * Key for a new field made from its name: `a-z`, digits and `_`, starting with
 * a letter, 50 characters at most — what the field API accepts. German umlauts
 * are spelled out rather than dropped ("Lieferdatum" must not lose its "ü" in
 * "Überw." → "ueberw").
 */
export function fieldKeyFromName(name: string): string {
  const spelled = name
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");
  let key = spelled.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (key === "") key = "feld";
  if (!/^[a-z]/.test(key)) key = `f_${key}`;
  return key.slice(0, 50).replace(/_+$/, "") || "feld";
}

export type FieldValueType = "TEXT" | "NUMBER" | "DATE";

/**
 * The type a new field should get, from the values in its column: dates only
 * if every filled cell is a date, numbers only if every filled cell is a number,
 * text otherwise. An empty column is text.
 */
export function guessFieldType(values: readonly string[]): FieldValueType {
  const filled = values.map((v) => v.trim()).filter((v) => v !== "");
  if (filled.length === 0) return "TEXT";
  if (filled.every((v) => parseDateValue(v).ok)) return "DATE";
  if (filled.every((v) => parseDecimal(v).ok)) return "NUMBER";
  return "TEXT";
}

/** Rows whose first cell is one of these are totals, not entries. */
const TOTAL_WORDS = new Set(["summe", "gesamt", "gesamtsumme", "total", "totals", "sum", "σ", "somme"]);

export function isTotalLabel(cell: string): boolean {
  return TOTAL_WORDS.has(cell.trim().toLowerCase().replace(/[:.]+$/, ""));
}

const SALE_WORDS: Record<string, "OWNED" | "WISHLIST" | "SOLD"> = {
  verkauft: "SOLD", sold: "SOLD", vendu: "SOLD", vendue: "SOLD",
  besitz: "OWNED", "im besitz": "OWNED", owned: "OWNED", vorhanden: "OWNED", lager: "OWNED", aktiv: "OWNED", "in stock": "OWNED", possede: "OWNED", "possédé": "OWNED",
  wunsch: "WISHLIST", wunschliste: "WISHLIST", wishlist: "WISHLIST", "wish list": "WISHLIST", souhait: "WISHLIST", "souhaité": "WISHLIST",
};

/**
 * The status of an entry as a table writes it (1.19): sold, owned (also the
 * collector's "Lager" = in stock and "Aktiv" = still listed, both still owned)
 * or wishlist. Anything else is not guessed.
 */
export function parseSaleStatus(raw: string): Converted<"OWNED" | "WISHLIST" | "SOLD"> {
  const w = word(raw);
  if (w === "") return EMPTY;
  const v = SALE_WORDS[w];
  return v ? { ok: true, value: v } : INVALID;
}
