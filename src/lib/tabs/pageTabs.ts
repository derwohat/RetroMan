/**
 * Tabs for pages with more than three cards — Codebook product-standards.md,
 * "Mehr als 3 Karten auf einer Seite: Reiter", and Brandbook §14.1. A page, or
 * a tab of a page, shows at most three cards; from the fourth on they are
 * spread over tabs, grouped by topic, with the first tab as the default.
 *
 * The split lives here as constants so that a test can hold it: no tab above
 * three cards, every card exactly once (pageTabs.test.mjs). Without that, the
 * next feature quietly grows a tab to four. Chosen 16.12.2026 in the artifact,
 * section G, variant G1.
 *
 * Kept free of React and Next imports so it can be tested on its own.
 */

export const MAX_CARDS_PER_TAB = 3;

export interface TabSpec {
  /** Goes into the address as ?tab=… — German, like the rest of RetroMan's paths. */
  readonly id: string;
  /**
   * The cards this tab shows, by name. A card that appears only under a
   * condition still counts; so do wish and sale, although an entry shows only
   * one of the two.
   */
  readonly cards: readonly string[];
}

/** Item detail page. The head card (cover, title, tags) stays above the tabs. */
export const ITEM_TABS = [
  { id: "uebersicht", cards: ["general", "purchase", "categoryFields"] },
  { id: "wert", cards: ["wish", "sale", "grading"] },
  { id: "inhalt", cards: ["tracklist", "notes", "moreDetails"] },
  { id: "verwalten", cards: ["cover", "dangerZone"] },
] as const satisfies readonly TabSpec[];

/** Statistics. The row of figure tiles counts as one card and stays above the tabs. */
export const STATS_TABS = [
  { id: "bestand", cards: ["perCollection", "condition", "valuePerCollection"] },
  { id: "verlauf", cards: ["addedLast12", "byYear"] },
] as const satisfies readonly TabSpec[];

// Admin settings have no tabs any more: Codebook "Einstellungen aufteilen",
// Harmonisierung 21.12.2026 — collected settings use the sidebar submenu only
// (System, Quellen, Benachrichtigungen, Darstellung are entries of "Einstellungen").

/**
 * Own profile ("Mein Konto": tabs stay for the areas of one specialist page).
 * "appearance" moved to the settings entry "Darstellung".
 */
export const PROFILE_TABS = [
  { id: "profil", cards: ["personalData"] },
  { id: "daten", cards: ["export", "gdpr"] },
  { id: "sicherheit", cards: ["changePassword", "mfa"] },
  { id: "tags", cards: ["tags"] },
] as const satisfies readonly TabSpec[];

export type TabId<T extends readonly TabSpec[]> = T[number]["id"];

/**
 * The tab a ?tab= value stands for. Only the listed ids count (allow-list);
 * anything else — missing, mistyped, from an old link — is the default tab.
 */
export function resolveTab<T extends readonly TabSpec[]>(tabs: T, raw: string | null | undefined): TabId<T> {
  const match = tabs.find((tab) => tab.id === raw);
  return (match ?? tabs[0]).id;
}

/**
 * The address for a tab: the default tab leaves ?tab= out, so the plain page
 * address stays the plain page. Other query parameters are kept.
 */
export function tabHref<T extends readonly TabSpec[]>(tabs: T, pathname: string, search: string, id: TabId<T>): string {
  const params = new URLSearchParams(search);
  if (id === tabs[0].id) params.delete("tab");
  else params.set("tab", id);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
