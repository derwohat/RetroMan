/**
 * Region of a game release, as TheGamesDB reports it.
 *
 * Every game entry there carries `region_id` and `country_id`. They are not in
 * the published API description, but `/v1/Regions` and `/v1/Countries` list
 * them and live answers match known release dates (checked 01.12.2026 against
 * 100 hits: Super Mario World on SNES is 1990-11-21 / Japan, 1991-08-23 / USA,
 * 1992 / United Kingdom). The data is patchy: about half of all entries have
 * no region (0) or "Other" (9), and the USA appears as both NTSC (1) and
 * NTSC-U (2). So the country decides first and the region only fills in
 * where there is no country.
 */

export const REGIONS = ["PAL-EU", "NTSC-U", "NTSC-J"] as const;
export type Region = (typeof REGIONS)[number];

export const DEFAULT_REGION: Region = "PAL-EU";

/** Where a hit stands relative to the region the person collects in. */
export type RegionGroup = "own" | "unknown" | "other";

/** What an entry is, independent of who is looking. */
export type EntryRegion = Region | "OTHER" | "UNKNOWN";

export function isRegion(value: unknown): value is Region {
  return typeof value === "string" && (REGIONS as readonly string[]).includes(value);
}

// TheGamesDB country ids (/v1/Countries). Only countries that clearly belong
// to one of the three zones are listed; everything else is "other".
const EUROPE = new Set([
  3, 5, 6, 9, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 30, 33, 34, 37, 38, 39, 42, 44, 45,
]); // AT BE BG CH CZ DE DK ES FI FR GB GR HR HU IE IT MT NL NO PL PT RO SE SI SK
const NORTH_AMERICA = new Set([8, 50]); // Canada, USA
const JAPAN = 28;

// TheGamesDB region ids (/v1/Regions): 1 NTSC, 2 NTSC-U, 3 NTSC-C, 4 NTSC-J,
// 5 NTSC-K, 6 PAL, 7 PAL-A, 8 PAL-B, 9 Other. 0 means not set.
// 1 (plain NTSC) says nothing about the continent and stays unknown; 7 and 8
// are not documented anywhere, so they are not guessed to be European.
const REGION_ID_UNKNOWN = new Set([0, 1, 9]);

export function regionOfEntry(regionId: number | null | undefined, countryId: number | null | undefined): EntryRegion {
  const country = Number(countryId ?? 0);
  if (country > 0) {
    if (EUROPE.has(country)) return "PAL-EU";
    if (NORTH_AMERICA.has(country)) return "NTSC-U";
    if (country === JAPAN) return "NTSC-J";
    return "OTHER";
  }

  const region = Number(regionId ?? 0);
  if (REGION_ID_UNKNOWN.has(region) || !Number.isFinite(region)) return "UNKNOWN";
  if (region === 6) return "PAL-EU";
  if (region === 2 || region === 3) return "NTSC-U";
  if (region === 4) return "NTSC-J";
  return "OTHER";
}

export function groupFor(entry: EntryRegion, own: Region): RegionGroup {
  if (entry === own) return "own";
  if (entry === "UNKNOWN") return "unknown";
  return "other";
}

const GROUP_ORDER: Record<RegionGroup, number> = { own: 0, unknown: 1, other: 2 };

/**
 * Orders hits own region first, then unknown, then the rest. The sort is
 * stable, so the order the source returned (its relevance) holds inside
 * each group.
 */
export function sortByRegionGroup<T extends { regionGroup: RegionGroup }>(hits: readonly T[]): T[] {
  return hits
    .map((hit, index) => ({ hit, index }))
    .sort((a, b) => GROUP_ORDER[a.hit.regionGroup] - GROUP_ORDER[b.hit.regionGroup] || a.index - b.index)
    .map(({ hit }) => hit);
}

/**
 * Cuts a sorted list to `limit` hits of the own and the unknown group, and
 * keeps every hit of the other regions. Cutting the whole list would let a
 * full own and unknown group push the folded "other regions" out of reach,
 * so the fold would be empty although the source had entries for it.
 */
export function limitVisible<T extends { regionGroup: RegionGroup }>(sorted: readonly T[], limit: number): T[] {
  let shown = 0;
  return sorted.filter((hit) => {
    if (hit.regionGroup === "other") return true;
    shown += 1;
    return shown <= limit;
  });
}

/**
 * The region that applies: the collection's own setting if there is a valid
 * one, else the person's, else the default. A stored value that is no longer
 * on the list is ignored rather than trusted.
 */
export function effectiveRegion(collectionOverride: unknown, userPreferred: unknown): Region {
  if (isRegion(collectionOverride)) return collectionOverride;
  if (isRegion(userPreferred)) return userPreferred;
  return DEFAULT_REGION;
}
