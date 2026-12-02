/**
 * The fixed targets a table column can fill, and the suggestion that proposes
 * one from the column's name and its values (1.16).
 *
 * A name alone is not enough: the "Status" column of a collector's sheet holds
 * "Lager" and "Verkauft", RetroMan's "Status" holds CIB or sealed. A suggestion
 * is only made if every value in the column also converts.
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

export const FIXED_KEYS = [
  "title",
  "year",
  "condition",
  "itemStatus",
  "purchasePrice",
  "purchaseDate",
  "store",
  "location",
  "quantity",
  "barcode",
  "notes",
  "description",
  "coverUrl",
  "isFavorite",
  "wishlist",
  "collection",
  "soldPrice",
  "soldDate",
  "saleStatus",
] as const;
export type FixedKey = (typeof FIXED_KEYS)[number];

export function isFixedKey(value: unknown): value is FixedKey {
  return typeof value === "string" && (FIXED_KEYS as readonly string[]).includes(value);
}

/** Does this non-empty text read as a value of the field? Text fields take anything. */
export function fitsFixed(key: FixedKey, value: string): boolean {
  switch (key) {
    case "year":
      return parseYear(value).ok;
    case "condition":
      return parseCondition(value).ok;
    case "itemStatus":
      return parseItemStatus(value).ok;
    case "purchasePrice":
    case "soldPrice":
      return parseDecimal(value).ok;
    case "purchaseDate":
    case "soldDate":
      return parseDateValue(value).ok;
    case "saleStatus":
      return parseSaleStatus(value).ok;
    case "quantity":
      return parseInteger(value).ok;
    case "isFavorite":
    case "wishlist":
      return parseBoolean(value).ok;
    case "coverUrl":
      return /^https?:\/\//i.test(value.trim());
    default:
      return true;
  }
}

// Column names as German, English and French spreadsheets write them.
const ALIASES: Record<FixedKey, readonly string[]> = {
  title: ["titel", "title", "name", "produkt", "bezeichnung", "artikel", "spiel", "film", "album", "buch", "titre", "nom"],
  year: ["jahr", "erscheinungsjahr", "year", "release year", "année", "annee"],
  condition: ["zustand", "condition", "état", "etat"],
  itemStatus: ["status", "ausführung", "ausfuehrung", "edition", "completeness", "vollständigkeit", "complétude"],
  purchasePrice: ["kaufpreis", "preis", "einkauf", "einkaufspreis", "price", "purchase price", "prix", "prix d'achat"],
  purchaseDate: ["kaufdatum", "gekauft am", "gekauft", "purchase date", "bought", "date d'achat"],
  store: ["laden", "shop", "geschäft", "geschaeft", "händler", "haendler", "store", "vendor", "magasin"],
  location: ["lagerort", "standort", "ort", "location", "emplacement"],
  quantity: ["anzahl", "menge", "stückzahl", "stueckzahl", "stk", "quantity", "qty", "quantité", "quantite"],
  barcode: ["barcode", "ean", "upc", "isbn", "gtin", "code-barres"],
  notes: ["notizen", "notiz", "bemerkung", "bemerkungen", "anmerkung", "kommentar", "notes", "comment", "remarques"],
  description: ["beschreibung", "description"],
  coverUrl: ["cover", "cover-adresse", "coveradresse", "cover url", "bild", "image", "image url", "imageurl"],
  isFavorite: ["favorit", "favorite", "favourite", "favori"],
  wishlist: ["wunschliste", "wunsch", "wishlist", "liste de souhaits"],
  collection: ["sammlung", "collection"],
  // "Verkauft" is the price in the collector's sheet, so the name only counts if the values are numbers.
  soldPrice: ["verkaufspreis", "erlös", "erloes", "verkauft für", "verkauft", "sale price", "sold price", "prix de vente"],
  soldDate: ["verkaufsdatum", "verkauft am", "sale date", "sold date", "date de vente"],
  saleStatus: ["status", "verkaufsstatus", "bestand"],
};

/** "Preis (€)" and "Preis" are the same column name. */
function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[\s_]+/g, " ")
    .trim();
}

export function suggestFixed(header: string, values: readonly string[]): FixedKey | null {
  const name = normalizeHeader(header);
  if (name === "") return null;
  for (const key of FIXED_KEYS) {
    if (!ALIASES[key].includes(name)) continue;
    // Every filled cell has to survive the conversion, or the name was a coincidence.
    const filled = values.filter((v) => v.trim() !== "");
    if (filled.every((v) => fitsFixed(key, v))) return key;
  }
  return null;
}
