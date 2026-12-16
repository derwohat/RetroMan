// Holds the split of pages into tabs (Codebook product-standards.md, "Mehr als
// 3 Karten auf einer Seite: Reiter"): no tab above three cards, every card in
// exactly one tab, ids that are safe in an address, and the ?tab= reading that
// lands on the default for anything not listed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ADMIN_SETTINGS_TABS,
  ITEM_TABS,
  MAX_CARDS_PER_TAB,
  PROFILE_TABS,
  STATS_TABS,
  resolveTab,
  tabHref,
} from "./pageTabs.ts";

const PAGES = {
  item: ITEM_TABS,
  stats: STATS_TABS,
  adminSettings: ADMIN_SETTINGS_TABS,
  profile: PROFILE_TABS,
};

for (const [page, tabs] of Object.entries(PAGES)) {
  test(`${page}: no tab carries more than ${MAX_CARDS_PER_TAB} cards`, () => {
    for (const tab of tabs) {
      assert.ok(tab.cards.length >= 1, `${page}/${tab.id} is empty`);
      assert.ok(tab.cards.length <= MAX_CARDS_PER_TAB, `${page}/${tab.id} has ${tab.cards.length} cards`);
    }
  });

  test(`${page}: every card sits in exactly one tab, ids are unique and address-safe`, () => {
    const cards = tabs.flatMap((tab) => tab.cards);
    assert.equal(new Set(cards).size, cards.length, `a card appears twice on ${page}`);
    const ids = tabs.map((tab) => tab.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.match(id, /^[a-z]+$/);
  });
}

test("the item page keeps all its cards after the split", () => {
  const cards = new Set(ITEM_TABS.flatMap((tab) => tab.cards));
  for (const card of ["general", "purchase", "categoryFields", "wish", "sale", "grading", "tracklist", "notes", "moreDetails", "cover", "dangerZone"]) {
    assert.ok(cards.has(card), `${card} is missing`);
  }
});

test("?tab= is an allow-list: unknown, empty and missing values fall back to the default", () => {
  assert.equal(resolveTab(ITEM_TABS, "wert"), "wert");
  assert.equal(resolveTab(ITEM_TABS, null), "uebersicht");
  assert.equal(resolveTab(ITEM_TABS, ""), "uebersicht");
  assert.equal(resolveTab(ITEM_TABS, "Wert"), "uebersicht");
  assert.equal(resolveTab(ITEM_TABS, "constructor"), "uebersicht");
  assert.equal(resolveTab(PROFILE_TABS, "daten"), "daten");
});

test("the default tab keeps the plain address; other parameters stay", () => {
  assert.equal(tabHref(STATS_TABS, "/stats", "?tab=verlauf", "bestand"), "/stats");
  assert.equal(tabHref(STATS_TABS, "/stats", "", "verlauf"), "/stats?tab=verlauf");
  assert.equal(tabHref(PROFILE_TABS, "/profile", "?x=1&tab=daten", "sicherheit"), "/profile?x=1&tab=sicherheit");
  assert.equal(tabHref(PROFILE_TABS, "/profile", "?x=1&tab=daten", "profil"), "/profile?x=1");
});

// The pages render through the shared bar and the address hook; a page that
// went back to its own useState would lose reload and links to a tab.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const pageSources = {
  item: [read("../../app/(app)/collection/[collectionId]/[itemId]/page.tsx"), "ITEM_TABS"],
  stats: [read("../../app/(app)/stats/page.tsx"), "STATS_TABS"],
  adminSettings: [read("../../app/(app)/admin/settings/page.tsx"), "ADMIN_SETTINGS_TABS"],
  profile: [read("../../app/(app)/profile/page.tsx"), "PROFILE_TABS"],
};

for (const [page, [source, constant]] of Object.entries(pageSources)) {
  test(`${page}: uses the shared tab bar, keeps the tab in the address, mounts only the open tab`, () => {
    assert.match(source, new RegExp(`useTabParam\\(${constant}\\)`));
    assert.match(source, /<TabBar\b/);
    for (const tab of PAGES[page]) {
      assert.match(source, new RegExp(`(tab|activeTab) === "${tab.id}" && \\(`), `${page}/${tab.id} is not rendered conditionally`);
    }
  });
}

test("switching replaces the history entry instead of adding one", () => {
  const hook = read("../../hooks/useTabParam.ts");
  assert.match(hook, /window\.history\.replaceState\(/);
  assert.doesNotMatch(hook, /pushState|router\.push/);
});
