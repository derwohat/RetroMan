"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { ItemForm } from "@/components/items/ItemForm";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { CollectionRegionButton } from "@/components/collection/CollectionRegionButton";
import { ShelfView }  from "@/components/views/ShelfView";
import { CdWallView } from "@/components/views/CdWallView";
import { SpineView }  from "@/components/views/SpineView";
import { SimpleView } from "@/components/views/SimpleView";
import { TableView }  from "@/components/views/TableView";
import {
  VIEW_AVAILABILITY,
  VIEW_ICONS,
  type ViewType,
  type MediaType,
  type ViewItem,
  type CategoryField,
} from "@/components/views/types";
import { useTranslations } from "@/components/LanguageProvider";

type CollectionTagGroup = { groupId: string; showInView: boolean; group: { id: string; name: string; color: string; linkedField?: string | null } };
type Collection = {
  id: string;
  name: string;
  icon: string | null;
  mediaType: MediaType;
  fields: CategoryField[];
  tagGroups: CollectionTagGroup[];
};

export default function CollectionPage() {
  const { collectionId } = useParams<{ collectionId: string }>();
  const { t } = useTranslations();

  const [collection, setCollection]    = useState<Collection | null>(null);
  const [items, setItems]              = useState<ViewItem[]>([]);
  const [loading, setLoading]          = useState(true);
  const [activeView, setActiveView]    = useState<ViewType>("SHELF");
  const [visibleTags, setVisibleTags]  = useState<string[]>([]);
  const [sizeLevel, setSizeLevel]      = useState<number>(3);
  const [showTagPanel, setShowTagPanel] = useState(false);
  const [showForm, setShowForm]        = useState(false);
  const [showSold, setShowSold]        = useState(false);
  const [tab, setTab]                  = useState<"own" | "wish">("own");
  const tagPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/collections")
      .then((r) => r.json())
      .then((cols: Collection[]) => setCollection(cols.find((c) => c.id === collectionId) ?? null));
  }, [collectionId]);

  useEffect(() => {
    const stored = localStorage.getItem(`view_${collectionId}`) as ViewType | null;
    if (stored) setActiveView(stored);
    const storedSize = localStorage.getItem(`view_size_${collectionId}`);
    if (storedSize) setSizeLevel(Number(storedSize));
    try { setShowSold(localStorage.getItem(`show_sold_${collectionId}`) === "1"); } catch { /* a convenience, not a need */ }

    fetch(`/api/collection-settings/${collectionId}`)
      .then((r) => r.json())
      .then((s) => {
        const view = (localStorage.getItem(`view_${collectionId}`) as ViewType | null) ?? s.viewType ?? "SHELF";
        setActiveView(view);
        setVisibleTags(s.visibleTags ?? []);
      })
      .catch(() => {});
  }, [collectionId]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (tagPanelRef.current && !tagPanelRef.current.contains(e.target as Node)) setShowTagPanel(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/items?collectionId=${collectionId}`);
    if (res.ok) setItems(await res.json());
    setLoading(false);
  }, [collectionId]);

  useEffect(() => { loadItems(); }, [loadItems]);

  async function saveViewSettings(view: ViewType, tags: string[]) {
    await fetch(`/api/collection-settings/${collectionId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ viewType: view, visibleTags: tags }),
    });
  }

  function handleViewChange(view: ViewType) {
    setActiveView(view);
    localStorage.setItem(`view_${collectionId}`, view);
    saveViewSettings(view, visibleTags);
  }

  function handleSizeChange(value: number) {
    setSizeLevel(value);
    localStorage.setItem(`view_size_${collectionId}`, String(value));
  }

  function handleShowSold(on: boolean) {
    setShowSold(on);
    try { localStorage.setItem(`show_sold_${collectionId}`, on ? "1" : "0"); } catch { /* ignore */ }
  }

  function toggleTag(key: string) {
    const next = visibleTags.includes(key) ? visibleTags.filter((t) => t !== key) : [...visibleTags, key];
    setVisibleTags(next);
    saveViewSettings(activeView, next);
  }

  const availableViews = collection
    ? VIEW_AVAILABILITY[collection.mediaType] ?? ["SHELF", "SIMPLE", "TABLE"]
    : (["SHELF", "SIMPLE", "TABLE"] as ViewType[]);

  const SLIDER_VIEWS: ViewType[] = ["CDWALL", "SHELF", "SIMPLE"];

  // The stock (1.19): what the person owns. Sold entries stay out of the list and
  // the count unless asked for, with a badge when they are shown. Wishes (1.20)
  // have a tab of their own, so the stock list holds nothing that is not owned.
  const soldCount = items.filter((i) => i.collectionStatus === "SOLD").length;
  const wishCount = items.filter((i) => i.collectionStatus === "WISHLIST").length;
  const ownedCount = items.filter((i) => i.collectionStatus === "OWNED").length;
  // The tabs only exist while there is a wish; the last one bought sends the list back to the stock.
  const activeTab: "own" | "wish" = tab === "wish" && wishCount > 0 ? "wish" : "own";
  const shownItems = activeTab === "wish"
    ? items.filter((i) => i.collectionStatus === "WISHLIST")
    : items.filter((i) => i.collectionStatus === "OWNED" || (showSold && i.collectionStatus === "SOLD"));

  const viewProps = {
    items: shownItems,
    categoryIcon: collection?.icon ?? "📦",
    visibleTags,
    fields: collection?.fields ?? [],
    chipGroups: (collection?.tagGroups ?? [])
      .filter((tg) => tg.showInView)
      .map((tg) => ({ groupId: tg.groupId, name: tg.group.name, color: tg.group.color ?? "#ff2d95", linkedField: tg.group.linkedField })),
    size: sizeLevel,
  };

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-heading text-xs text-primary-text-strong neon-glow uppercase tracking-widest flex items-center gap-2">
            <CategoryIcon icon={collection?.icon ?? null} className="h-4 w-4" />
            {collection?.name ?? t.collection.fallbackName}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading
              ? t.common.loading
              : activeTab === "wish"
                ? `${wishCount} ${t.stats.wishlist}`
                : [
                    `${ownedCount} ${ownedCount === 1 ? t.collection.entry : t.collection.entries}`,
                    showSold && soldCount > 0 ? t.collection.soldCount.replace("{n}", String(soldCount)) : null,
                  ].filter(Boolean).join(" · ")}
          </p>
        </div>

        {/* Toolbar — wraps rather than running past the right edge; five
            controls do not fit on one phone line. */}
        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
          {/* Size slider — only for grid views */}
          {SLIDER_VIEWS.includes(activeView) && (
            <div className="flex h-[32px] items-center gap-1.5 rounded-md border border-border bg-muted px-2">
              <button onClick={() => handleSizeChange(Math.max(1, sizeLevel - 1))} className="tap-target grid h-[30px] w-[30px] shrink-0 place-items-center text-muted-foreground hover:text-foreground transition" title="Kleiner">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
                </svg>
              </button>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={sizeLevel}
                onChange={(e) => handleSizeChange(Number(e.target.value))}
                className="w-16 h-1 accent-primary cursor-pointer"
              />
              <button onClick={() => handleSizeChange(Math.min(5, sizeLevel + 1))} className="tap-target grid h-[30px] w-[30px] shrink-0 place-items-center text-muted-foreground hover:text-foreground transition" title="Größer">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <rect x="2" y="2" width="9" height="9" rx="1"/><rect x="13" y="2" width="9" height="9" rx="1"/><rect x="2" y="13" width="9" height="9" rx="1"/><rect x="13" y="13" width="9" height="9" rx="1"/>
                </svg>
              </button>
            </div>
          )}

          {/* View switcher */}
          {/* All heights in px, not rem: the font-size setting changes the root size.
              Segment of 32 px with the brand "Hauch" as its surface and a 1 px line; the
              active entry is white with a 1 px brand edge and brand text (Codebook
              "Reiter-Leiste", Harmonisierung 21.12.2026). The segment changes the
              view of the same data, a tab changes the content: hence two looks. */}
          <div className="flex h-[32px] items-center gap-0.5 rounded-md border border-brand-edge/35 bg-brand-soft/45 p-px">
            {availableViews.map((view) => (
              <button
                key={view}
                title={t.views[view]}
                onClick={() => handleViewChange(view)}
                className={`tap-target flex items-center justify-center w-8 h-[28px] rounded text-sm transition ${
                  // Same look as the active tab in the profile (Codebook "Reiter-Leiste"): the tinted brand
                  // surface with a 1px brand edge inside, not a filled brand block. Height stays 36px so it
                  // lines up with the other controls in this row.
                  activeView === view ? "bg-card text-primary-text-strong ring-1 ring-inset ring-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {VIEW_ICONS[view]}
              </button>
            ))}
          </div>

          {/* Sold entries are hidden by default (1.19); only offered where there are some. */}
          {soldCount > 0 && activeTab === "own" && (
            <label className="flex h-[32px] cursor-pointer items-center gap-2 rounded-md border border-border bg-muted px-3 text-xs text-foreground">
              <input type="checkbox" checked={showSold} onChange={(e) => handleShowSold(e.target.checked)} className="accent-primary" />
              {t.collection.showSold} ({soldCount})
            </label>
          )}

          {/* Region for hits and covers — only games have regional editions */}
          {collection?.mediaType === "GAME" && <CollectionRegionButton collectionId={collectionId} />}

          {/* Tag/chip settings */}
          {(collection?.fields?.length ?? 0) > 0 && (
            <div className="relative" ref={tagPanelRef}>
              <button
                onClick={() => setShowTagPanel((p) => !p)}
                title={t.collection.visibleFields}
                className={`h-[32px] flex items-center gap-1.5 rounded-md border px-3 text-xs transition ${showTagPanel ? "border-primary text-primary-text-strong" : "border-border text-muted-foreground hover:border-primary hover:text-primary-text-strong"}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
                {t.collection.fields}
                {visibleTags.length > 0 && (
                  <span className="rounded-full bg-primary w-4 h-4 text-[10px] text-primary-foreground flex items-center justify-center">{visibleTags.length}</span>
                )}
              </button>
              {showTagPanel && (
                <div className="absolute right-0 top-9 z-20 w-56 rounded-lg border border-border bg-card shadow-xl p-3 space-y-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.collection.showAsChip}</p>
                  {collection?.fields.map((field) => (
                    <label key={field.fieldKey} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={visibleTags.includes(field.fieldKey)} onChange={() => toggleTag(field.fieldKey)} className="rounded" />
                      <span className="text-xs text-foreground">{field.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Add button */}
          <button
            onClick={() => setShowForm(true)}
            className="h-[32px] flex items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground uppercase tracking-wider transition hover:opacity-90"
          >
            {t.collection.add}
          </button>
        </div>
      </div>

      {/* Tabs "Besitz · Wunschliste" (1.20, variant F); same look as the tabs of the profile. */}
      {wishCount > 0 && (
        <div role="tablist" aria-label={collection?.name} className="flex gap-1.5">
          {([
            { id: "own", label: t.collection.tabOwned, count: ownedCount },
            { id: "wish", label: t.stats.wishlist, count: wishCount },
          ] as const).map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={activeTab === entry.id}
              onClick={() => setTab(entry.id)}
              className={`flex-none whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm transition-colors ${
                activeTab === entry.id
                  ? "bg-primary/10 font-semibold text-primary-text-strong ring-1 ring-inset ring-primary/55"
                  : "font-medium text-muted-foreground hover:text-foreground"
              }`}
            >
              {entry.label}
              <span className="ml-1.5 tabular-nums text-xs font-normal text-muted-foreground">{entry.count}</span>
            </button>
          ))}
        </div>
      )}

      {/* View */}
      {!loading && (
        <>
          {activeView === "SHELF"  && <ShelfView  {...viewProps} />}
          {activeView === "CDWALL" && <CdWallView {...viewProps} />}
          {activeView === "SPINE"  && <SpineView  {...viewProps} />}
          {activeView === "SIMPLE" && <SimpleView {...viewProps} />}
          {activeView === "TABLE"  && <TableView  {...viewProps} />}
        </>
      )}

      {showForm && collection && (
        <ItemForm
          collection={collection}
          collectionId={collection.id}
          item={null}
          onClose={() => setShowForm(false)}
          onSaved={(savedStatus) => { setShowForm(false); setTab(savedStatus === "WISHLIST" ? "wish" : "own"); loadItems(); }}
        />
      )}
    </div>
  );
}
