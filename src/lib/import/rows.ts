/**
 * One table row, checked and converted (1.16). The server runs this on every
 * row it is sent, whatever the browser claimed in its preview.
 *
 * Security-relevant: every value arrives as plain text from a file the person
 * chose and the browser forwarded. Nothing here trusts a type, a length or a
 * format; each value is converted or refused, and a refusal names the cell.
 */

import {
  parseBoolean,
  parseCondition,
  parseDateValue,
  parseDecimal,
  parseInteger,
  parseItemStatus,
  parseSaleStatus,
  parseYear,
} from "./convert.ts";
import type { FixedKey } from "./fields.ts";

export type ProblemCode =
  | "titleMissing"
  | "tooLong"
  | "notNumber"
  | "notInteger"
  | "notYear"
  | "notDate"
  | "notBool"
  | "negative"
  | "range"
  | "unknownCondition"
  | "unknownStatus"
  | "optionUnknown"
  | "badUrl"
  | "collectionUnknown"
  | "unknownSaleStatus"
  | "saleDataWithoutSold";

export type Problem = { code: ProblemCode; field: string; value: string };

export type FieldKind = "TEXT" | "TEXTAREA" | "NUMBER" | "DATE" | "SELECT" | "BOOLEAN";

/** A custom field as it exists (or will exist) in the row's target collection. */
export type FieldDef = { id: string; name: string; type: FieldKind; options: readonly string[] };

export type RowResult =
  | {
      ok: true;
      title: string;
      collectionName: string | null;
      /** Input for parseItemFields: typed, but not yet through its own limits. */
      item: Record<string, unknown>;
      coverUrl: string | null;
      custom: Array<{ fieldId: string; value: string }>;
    }
  | { ok: false; problem: Problem };

const MAX_TITLE = 500;
const MAX_SHORT = 500;
const MAX_LONG = 20_000;
const MAX_URL = 2_000;
const MAX_QUANTITY = 10_000;
/** purchasePrice is Decimal(10,2): eight digits before the point. */
const MAX_PRICE = 99_999_999.99;
const MAX_CUSTOM_TEXT = 2_000;

const fail = (code: ProblemCode, field: string, value: string): RowResult => ({
  ok: false,
  problem: { code, field, value: value.slice(0, 80) },
});

type Step<T> = { ok: true; value: T | null } | { ok: false; problem: Problem };

function text(field: string, raw: string, max: number): Step<string> {
  const v = raw.trim();
  if (v === "") return { ok: true, value: null };
  if (v.length > max) return { ok: false, problem: { code: "tooLong", field, value: v.slice(0, 40) } };
  return { ok: true, value: v };
}

function convertCustom(def: FieldDef, raw: string): Step<string> {
  const v = raw.trim();
  if (v === "") return { ok: true, value: null };
  const bad = (code: ProblemCode): Step<string> => ({ ok: false, problem: { code, field: def.name, value: v.slice(0, 80) } });
  switch (def.type) {
    case "NUMBER": {
      const n = parseDecimal(v);
      if (!n.ok || n.value === null) return bad("notNumber");
      return { ok: true, value: String(n.value) };
    }
    case "DATE": {
      const d = parseDateValue(v);
      if (!d.ok || d.value === null) return bad("notDate");
      return { ok: true, value: d.value };
    }
    case "BOOLEAN": {
      const b = parseBoolean(v);
      if (!b.ok || b.value === null) return bad("notBool");
      return { ok: true, value: b.value ? "true" : "false" };
    }
    case "SELECT": {
      const hit = def.options.find((o) => o.trim().toLowerCase() === v.toLowerCase());
      return hit === undefined ? bad("optionUnknown") : { ok: true, value: hit };
    }
    case "TEXTAREA":
      return v.length > MAX_LONG ? bad("tooLong") : { ok: true, value: v };
    default:
      return v.length > MAX_CUSTOM_TEXT ? bad("tooLong") : { ok: true, value: v };
  }
}

/**
 * @param values  the cells of one row by target: a fixed key, or a field id
 * @param fields  the custom fields valid for this row's collection, by id
 */
export function interpretRow(values: Readonly<Record<string, string>>, fields: ReadonlyMap<string, FieldDef>): RowResult {
  const get = (key: FixedKey): string => (typeof values[key] === "string" ? values[key] : "");

  const title = get("title").trim();
  if (title === "") return fail("titleMissing", "title", "");
  if (title.length > MAX_TITLE) return fail("tooLong", "title", title);

  const item: Record<string, unknown> = {};

  const year = parseYear(get("year"));
  if (!year.ok) return fail("notYear", "year", get("year"));
  if (year.value !== null) item.year = year.value;

  const price = parseDecimal(get("purchasePrice"));
  if (!price.ok) return fail("notNumber", "purchasePrice", get("purchasePrice"));
  if (price.value !== null) {
    if (price.value < 0) return fail("negative", "purchasePrice", get("purchasePrice"));
    if (price.value > MAX_PRICE) return fail("range", "purchasePrice", get("purchasePrice"));
    item.purchasePrice = price.value;
  }

  const date = parseDateValue(get("purchaseDate"));
  if (!date.ok) return fail("notDate", "purchaseDate", get("purchaseDate"));
  if (date.value !== null) item.purchaseDate = date.value;

  const quantity = parseInteger(get("quantity"));
  if (!quantity.ok) return fail("notInteger", "quantity", get("quantity"));
  if (quantity.value !== null) {
    if (quantity.value < 1 || quantity.value > MAX_QUANTITY) return fail("range", "quantity", get("quantity"));
    item.quantity = quantity.value;
  }

  const condition = parseCondition(get("condition"));
  if (!condition.ok) return fail("unknownCondition", "condition", get("condition"));
  if (condition.value !== null) item.condition = condition.value;

  const itemStatus = parseItemStatus(get("itemStatus"));
  if (!itemStatus.ok) return fail("unknownStatus", "itemStatus", get("itemStatus"));
  if (itemStatus.value !== null) item.itemStatus = itemStatus.value;

  const favorite = parseBoolean(get("isFavorite"));
  if (!favorite.ok) return fail("notBool", "isFavorite", get("isFavorite"));
  if (favorite.value !== null) item.isFavorite = favorite.value;

  const wishlist = parseBoolean(get("wishlist"));
  if (!wishlist.ok) return fail("notBool", "wishlist", get("wishlist"));
  if (wishlist.value !== null) item.collectionStatus = wishlist.value ? "WISHLIST" : "OWNED";

  // The sale (1.19). The status column wins; without one, a sale price or day
  // means the entry is sold. Sale data next to another status is refused, not
  // dropped: it would be thrown away without a word.
  const saleStatus = parseSaleStatus(get("saleStatus"));
  if (!saleStatus.ok) return fail("unknownSaleStatus", "saleStatus", get("saleStatus"));
  const soldPrice = parseDecimal(get("soldPrice"));
  if (!soldPrice.ok) return fail("notNumber", "soldPrice", get("soldPrice"));
  if (soldPrice.value !== null && soldPrice.value < 0) return fail("negative", "soldPrice", get("soldPrice"));
  if (soldPrice.value !== null && soldPrice.value > MAX_PRICE) return fail("range", "soldPrice", get("soldPrice"));
  const soldDate = parseDateValue(get("soldDate"));
  if (!soldDate.ok) return fail("notDate", "soldDate", get("soldDate"));
  const hasSaleData = soldPrice.value !== null || soldDate.value !== null;
  if (saleStatus.value !== null) item.collectionStatus = saleStatus.value;
  else if (hasSaleData) item.collectionStatus = "SOLD";
  if (hasSaleData && item.collectionStatus !== "SOLD") return fail("saleDataWithoutSold", "saleStatus", get("saleStatus"));
  if (soldPrice.value !== null) item.soldPrice = soldPrice.value;
  if (soldDate.value !== null) item.soldDate = soldDate.value;

  for (const key of ["store", "location", "barcode"] as const) {
    const t = text(key, get(key), MAX_SHORT);
    if (!t.ok) return { ok: false, problem: t.problem };
    if (t.value !== null) item[key] = t.value;
  }
  for (const key of ["notes", "description"] as const) {
    const t = text(key, get(key), MAX_LONG);
    if (!t.ok) return { ok: false, problem: t.problem };
    if (t.value !== null) item[key] = t.value;
  }

  // Security-relevant: the address ends up in an <img src>. Only http(s); a
  // javascript: or data: address is refused, not stored.
  let coverUrl: string | null = null;
  const rawUrl = get("coverUrl").trim();
  if (rawUrl !== "") {
    if (rawUrl.length > MAX_URL) return fail("tooLong", "coverUrl", rawUrl);
    let parsed: URL | null = null;
    try {
      parsed = new URL(rawUrl);
    } catch {
      parsed = null;
    }
    if (!parsed || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) return fail("badUrl", "coverUrl", rawUrl);
    coverUrl = rawUrl;
  }

  const custom: Array<{ fieldId: string; value: string }> = [];
  for (const [id, def] of fields) {
    const raw = typeof values[id] === "string" ? values[id] : "";
    const c = convertCustom(def, raw);
    if (!c.ok) return { ok: false, problem: c.problem };
    if (c.value !== null) custom.push({ fieldId: id, value: c.value });
  }

  const collectionName = get("collection").trim();
  return { ok: true, title, collectionName: collectionName === "" ? null : collectionName, item, coverUrl, custom };
}
