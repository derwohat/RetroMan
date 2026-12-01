import test from "node:test";
import assert from "node:assert/strict";
import { effectiveRegion, groupFor, isRegion, limitVisible, regionOfEntry, sortByRegionGroup } from "./region.ts";

// The cases below are real entries from TheGamesDB (probe of 01.12.2026).
test("the country decides before the region", () => {
  assert.equal(regionOfEntry(1, 50), "NTSC-U"); // SNES 1991-08-23, USA listed as plain NTSC
  assert.equal(regionOfEntry(2, 50), "NTSC-U"); // Sonic, Mega Drive, USA listed as NTSC-U
  assert.equal(regionOfEntry(4, 28), "NTSC-J"); // Super Mario World, 1990-11-21
  assert.equal(regionOfEntry(6, 18), "PAL-EU"); // United Kingdom
  assert.equal(regionOfEntry(6, 17), "PAL-EU"); // France
  assert.equal(regionOfEntry(6, 50), "NTSC-U"); // a wrong region does not beat the country
});

test("the region fills in where there is no country", () => {
  assert.equal(regionOfEntry(6, 0), "PAL-EU");
  assert.equal(regionOfEntry(2, 0), "NTSC-U");
  assert.equal(regionOfEntry(3, 0), "NTSC-U");
  assert.equal(regionOfEntry(4, 0), "NTSC-J");
});

test("missing, generic and 'Other' are unknown, not guessed", () => {
  assert.equal(regionOfEntry(0, 0), "UNKNOWN");
  assert.equal(regionOfEntry(9, 0), "UNKNOWN");
  assert.equal(regionOfEntry(1, 0), "UNKNOWN"); // plain NTSC, no country: could be Japan as well
  assert.equal(regionOfEntry(undefined, undefined), "UNKNOWN");
  assert.equal(regionOfEntry(null, null), "UNKNOWN");
});

test("regions and countries outside the three zones are 'other'", () => {
  assert.equal(regionOfEntry(5, 0), "OTHER"); // NTSC-K
  assert.equal(regionOfEntry(7, 0), "OTHER"); // PAL-A, undocumented, not assumed European
  assert.equal(regionOfEntry(0, 4), "OTHER"); // Australia
  assert.equal(regionOfEntry(0, 7), "OTHER"); // Brazil
});

test("a hit is own, unknown or other relative to the chosen region", () => {
  assert.equal(groupFor("PAL-EU", "PAL-EU"), "own");
  assert.equal(groupFor("UNKNOWN", "PAL-EU"), "unknown");
  assert.equal(groupFor("NTSC-U", "PAL-EU"), "other");
  assert.equal(groupFor("OTHER", "NTSC-J"), "other");
  assert.equal(groupFor("NTSC-J", "NTSC-J"), "own");
});

test("sorting puts own first, then unknown, then other, and keeps the source order inside a group", () => {
  const hits = [
    { id: "a", regionGroup: "other" },
    { id: "b", regionGroup: "unknown" },
    { id: "c", regionGroup: "own" },
    { id: "d", regionGroup: "other" },
    { id: "e", regionGroup: "own" },
    { id: "f", regionGroup: "unknown" },
  ];
  assert.deepEqual(sortByRegionGroup(hits).map((h) => h.id), ["c", "e", "b", "f", "a", "d"]);
  assert.deepEqual(hits.map((h) => h.id), ["a", "b", "c", "d", "e", "f"], "the input is not changed");
});

test("the limit counts own and unknown hits and never cuts the folded other regions", () => {
  const hits = [
    { id: "a", regionGroup: "own" }, { id: "b", regionGroup: "own" },
    { id: "c", regionGroup: "unknown" }, { id: "d", regionGroup: "unknown" },
    { id: "e", regionGroup: "other" }, { id: "f", regionGroup: "other" },
  ];
  assert.deepEqual(limitVisible(hits, 3).map((h) => h.id), ["a", "b", "c", "e", "f"]);
  assert.deepEqual(limitVisible(hits, 10).map((h) => h.id), ["a", "b", "c", "d", "e", "f"]);
  assert.deepEqual(limitVisible(hits, 0).map((h) => h.id), ["e", "f"]);
});

test("the collection's setting beats the person's, an invalid value is ignored", () => {
  assert.equal(effectiveRegion("NTSC-U", "PAL-EU"), "NTSC-U");
  assert.equal(effectiveRegion(null, "NTSC-J"), "NTSC-J");
  assert.equal(effectiveRegion(undefined, undefined), "PAL-EU");
  assert.equal(effectiveRegion("MARS", "NTSC-J"), "NTSC-J");
  assert.equal(effectiveRegion("NTSC-U", "MARS"), "NTSC-U");
  assert.equal(effectiveRegion("", ""), "PAL-EU");
});

test("only the three known zones are accepted as input", () => {
  assert.ok(isRegion("PAL-EU") && isRegion("NTSC-U") && isRegion("NTSC-J"));
  assert.ok(!isRegion("PAL") && !isRegion("") && !isRegion(null) && !isRegion(7));
});
