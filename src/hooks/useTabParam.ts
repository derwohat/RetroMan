"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { resolveTab, tabHref, type TabId, type TabSpec } from "@/lib/tabs/pageTabs";

/**
 * The active tab of a page, kept in the address as ?tab= (Codebook
 * product-standards.md, "Mehr als 3 Karten auf einer Seite: Reiter"): reload
 * and links stay on the tab, an unknown value lands on the default tab.
 *
 * Switching replaces the history entry instead of adding one, so Back leaves
 * the page rather than walking through its tabs. It goes through
 * window.history.replaceState, which Next.js feeds into useSearchParams — no
 * request to the server, unlike router.replace (Next docs, "Linking and
 * Navigating", window.history.replaceState).
 */
export function useTabParam<T extends readonly TabSpec[]>(tabs: T): [TabId<T>, (id: TabId<T>) => void] {
  const params = useSearchParams();
  const active = resolveTab(tabs, params.get("tab"));

  const select = useCallback(
    (id: TabId<T>) => {
      window.history.replaceState(null, "", tabHref(tabs, window.location.pathname, window.location.search, id));
    },
    [tabs],
  );

  return [active, select];
}
