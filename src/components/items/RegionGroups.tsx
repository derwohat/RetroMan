"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "@/components/LanguageProvider";
import type { EntryRegion, RegionGroup } from "@/lib/region/region";

/** What a search hit carries when it comes from a source that knows regions. */
export type RegionTagged = { region?: EntryRegion; regionGroup?: RegionGroup };

type Props<T extends RegionTagged> = {
  /** Already sorted by the server: own region, then unknown, then the rest. */
  items: readonly T[];
  /** `showRegion` is true where no heading says which region a row belongs to. */
  renderItem: (item: T, index: number, showRegion: boolean) => ReactNode;
};

const HEADING_CLASS = "col-span-full flex items-center gap-2 px-1 pt-1 text-[10px] uppercase tracking-wider text-muted-foreground after:h-px after:flex-1 after:bg-border after:content-['']";

/**
 * A hit list in three parts: the person's own region, entries without a
 * region, and everything else folded away. It renders as siblings, so the
 * caller's list or grid container decides the layout.
 *
 * Sources that know no regions (every media type but games) send no
 * `regionGroup`; then the list renders exactly as before, without headings.
 */
export function RegionGroups<T extends RegionTagged>({ items, renderItem }: Props<T>): ReactNode {
  const { t } = useTranslations();
  // The fold is tied to the list it was opened for, so a new search starts closed again.
  const [openFor, setOpenFor] = useState<readonly T[] | null>(null);
  const othersOpen = openFor === items;

  if (!items.some((item) => item.regionGroup)) {
    return <>{items.map((item, index) => renderItem(item, index, false))}</>;
  }

  const indexed = items.map((item, index) => ({ item, index }));
  const own = indexed.filter(({ item }) => item.regionGroup === "own");
  const unknown = indexed.filter(({ item }) => item.regionGroup === "unknown");
  const others = indexed.filter(({ item }) => item.regionGroup === "other");
  // Every row of the own group is of the same region, so the first one names it.
  const ownName = own[0]?.item.region;

  return (
    <>
      {own.length > 0 && (
        <p className={HEADING_CLASS}>
          <span className="font-semibold text-primary-text">{ownName}</span> · {t.region.yourRegion}
        </p>
      )}
      {own.map(({ item, index }) => renderItem(item, index, false))}

      {unknown.length > 0 && <p className={HEADING_CLASS}>{t.region.unknown}</p>}
      {unknown.map(({ item, index }) => renderItem(item, index, false))}

      {others.length > 0 && (
        <button
          type="button"
          aria-expanded={othersOpen}
          onClick={() => setOpenFor(othersOpen ? null : items)}
          className="col-span-full flex w-full items-center justify-between rounded-md border border-dashed border-border px-2 py-1.5 text-[11px] text-muted-foreground transition hover:border-primary hover:text-primary-text-strong"
        >
          <span>{t.region.others} ({others.length})</span>
          <span aria-hidden className={`transition-transform ${othersOpen ? "rotate-180" : ""}`}>▾</span>
        </button>
      )}
      {othersOpen && others.map(({ item, index }) => renderItem(item, index, true))}
    </>
  );
}

/** Short mark for a hit's region, e.g. "NTSC-J"; "Other" for the zones outside the three. */
export function useRegionMark(): (region: EntryRegion | undefined) => string | null {
  const { t } = useTranslations();
  return (region) => {
    if (!region || region === "UNKNOWN") return null;
    return region === "OTHER" ? t.region.other : region;
  };
}
