"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { DateField } from "@/components/ui/DateField";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { BarcodeScanner } from "./BarcodeScanner";
import { useTranslations } from "@/components/LanguageProvider";
import { TrailingUnit } from "@/components/ui/TrailingUnit";
import { RegionGroups, useRegionMark, type RegionTagged } from "./RegionGroups";

type CollectionField = {
  id: string;
  name: string;
  fieldKey: string;
  fieldType: string;
  options: string[];
  required: boolean;
};

type Collection = {
  id: string;
  name: string;
  icon: string | null;
  mediaType?: string;
  fields: CollectionField[];
  tagGroups?: Array<{ groupId: string; group: { id: string; name: string } }>;
};

export type FormItem = {
  id: string;
  title: string;
  year: number | null;
  condition: string | null;
  itemStatus: string | null;
  collectionStatus: string;
  isFavorite: boolean;
  location: string | null;
  quantity: number;
  barcode: string | null;
  description: string | null;
  notes: string | null;
  purchaseDate: string | null;
  purchasePrice: number | null;
  store: string | null;
  videoFormat: string | null;
  tags: Array<{ tag: { id: string; name: string } }>;
  images: Array<{ url: string | null; isPrimary: boolean }>;
};

type CoverResult = { url: string; label: string; source: string } & RegionTagged;
type MetadataResult = { title: string; year: number | null; description: string | null; imageUrl: string | null; externalId: string; externalSource: string; metadata: Record<string, unknown> | null } & RegionTagged;
type TagValue = { id: string; value: string };
type TagGroup = { id: string; name: string; values: TagValue[] };

interface Props {
  collection: Collection;
  collectionId: string;
  item: FormItem | null;
  onClose: () => void;
  /** Gets the status the entry was saved with, so the list can open on the right tab. */
  onSaved: (savedStatus: string) => void;
}

const CONDITION_KEYS = ["MINT", "VERY_GOOD", "GOOD", "USED", "POOR"] as const;
const ITEM_STATUS_KEYS = ["OPENED", "CIB", "SEALED", "GRADED"] as const;

const STANDARD_GROUP_NAMES = ["Shops", "Lagerort"];

const VIDEO_FORMATS = ["VHS", "DVD", "Blu-ray", "Ultra HD 4K", "LaserDisc", "HD DVD"];

export function ItemForm({ collection, collectionId, item, onClose, onSaved }: Props) {
  const { t } = useTranslations();
  const regionMark = useRegionMark();
  const CONDITIONS = CONDITION_KEYS.map((value) => ({ value, label: t.conditions[value] }));
  const ITEM_STATUSES = ITEM_STATUS_KEYS.map((value) => ({ value, label: t.item.statuses[value] }));
  const primaryImage = item?.images.find((i) => i.isPrimary) ?? item?.images[0];

  const [form, setForm] = useState({
    title:            item?.title ?? "",
    year:             item?.year?.toString() ?? "",
    condition:        item?.condition ?? "",
    itemStatus:       item?.itemStatus ?? "",
    collectionStatus: item?.collectionStatus ?? "OWNED",
    isFavorite:       item?.isFavorite ?? false,
    location:         item?.location ?? "",
    quantity:         item?.quantity?.toString() ?? "1",
    barcode:          item?.barcode ?? "",
    description:      item?.description ?? "",
    notes:            item?.notes ?? "",
    purchaseDate:     item?.purchaseDate ? item.purchaseDate.split("T")[0] : "",
    purchasePrice:    item?.purchasePrice?.toString() ?? "",
    store:            item?.store ?? "",
    imageUrl:         primaryImage?.url ?? "",
    videoFormat:      item?.videoFormat ?? "",
  });

  const [extraTagValues, setExtraTagValues] = useState<Record<string, string>>({});

  const [uploading, setUploading]         = useState(false);
  const [saving, setSaving]               = useState(false);
  const [error, setError]                 = useState("");
  const [coverResults, setCoverResults]   = useState<CoverResult[]>([]);
  const [coverLoading, setCoverLoading]   = useState(false);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [showScanner, setShowScanner]     = useState(false);
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeMessage, setBarcodeMessage] = useState("");
  // Remembers the number already looked up, so the automatic trigger does
  // not fire again on every keystroke after it.
  const lastLookup = useRef("");
  const [metaResults, setMetaResults]     = useState<MetadataResult[]>([]);
  const [metaLoading, setMetaLoading]     = useState(false);
  const [metaError, setMetaError]         = useState<string | null>(null);
  const [showMeta, setShowMeta]           = useState(false);
  const [selectedMeta, setSelectedMeta]   = useState<{ externalId: string; externalSource: string; metadata: Record<string, unknown> | null } | null>(null);
  const [tagGroups, setTagGroups]         = useState<TagGroup[]>([]);
  const fileRef      = useRef<HTMLInputElement>(null);
  const priceRef     = useRef<HTMLInputElement>(null);
  const pickerRef    = useRef<HTMLDivElement>(null);
  const metaRef      = useRef<HTMLDivElement>(null);
  const metaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const metaAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowCoverPicker(false);
      }
      if (metaRef.current && !metaRef.current.contains(e.target as Node)) {
        setShowMeta(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.ok ? r.json() : [])
      .then(setTagGroups)
      .catch(() => {});
  }, []);

  function set(key: string, value: string | boolean) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const searchMetadata = useCallback(async (titleOverride?: string) => {
    const q = (titleOverride ?? form.title).trim();
    if (q.length < 2 || !collection.mediaType || collection.mediaType === "CUSTOM") return;

    // Cancel any in-flight request before starting a new one
    metaAbortRef.current?.abort();
    const controller = new AbortController();
    metaAbortRef.current = controller;

    setShowMeta(true);
    setMetaLoading(true);
    setMetaResults([]);
    setMetaError(null);
    const p = new URLSearchParams({ title: q, mediaType: collection.mediaType, collectionId });
    if (form.year) p.set("year", form.year);
    try {
      const res = await fetch(`/api/metadata/search?${p}`, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const data = await res.json();
      if (res.ok) {
        setMetaResults(Array.isArray(data) ? data : []);
      } else if (data?.error === "no_key") {
        setMetaError(t.forms.noApiKey.replace("{source}", String(data.source)));
      } else {
        setMetaError(t.forms.searchFailed);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setMetaError(t.forms.searchUnavailable);
    } finally {
      if (!controller.signal.aborted) setMetaLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collection.mediaType, collectionId, form.year]);

  function handleTitleChange(value: string) {
    set("title", value);
    if (metaTimerRef.current) clearTimeout(metaTimerRef.current);
    if (value.trim().length >= 2 && collection.mediaType && collection.mediaType !== "CUSTOM") {
      metaTimerRef.current = setTimeout(() => searchMetadata(value.trim()), 400);
    } else {
      setShowMeta(false);
    }
  }

  function applyMetadata(r: MetadataResult) {
    const metaBarcode = (r.metadata?.barcode as string | undefined)
                     ?? (r.metadata?.isbn    as string | undefined);
    setForm((f) => ({
      ...f,
      title:       r.title,
      year:        r.year?.toString() ?? f.year,
      description: r.description ?? f.description,
      imageUrl:    r.imageUrl ?? f.imageUrl,
      barcode:     metaBarcode ?? f.barcode,
    }));
    setSelectedMeta({ externalId: r.externalId, externalSource: r.externalSource, metadata: r.metadata });
    setShowMeta(false);
  }

  async function searchCovers() {
    if (!form.title.trim()) return;
    setShowCoverPicker(true);
    setCoverLoading(true);
    setCoverResults([]);
    const p = new URLSearchParams({ title: form.title.trim(), mediaType: collection.mediaType ?? "CUSTOM", collectionId });
    if (form.year) p.set("year", form.year);
    try {
      const res = await fetch(`/api/cover-search?${p}`);
      if (res.ok) setCoverResults(await res.json());
    } finally {
      setCoverLoading(false);
    }
  }

  // A complete number searches by itself after a short pause. Without the
  // pause it would fire on every keystroke of a 13-digit code; without the
  // lastLookup guard it would fire again on each re-render.
  useEffect(() => {
    const clean = form.barcode.trim();
    if (!/^\d{8,14}$/.test(clean) || clean === lastLookup.current) return;
    const timer = setTimeout(() => { void lookupBarcode(clean); }, 700);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.barcode]);

  async function handleBarcodeDetected(ean: string) {
    setShowScanner(false);
    set("barcode", ean);
    await lookupBarcode(ean);
  }

  /**
   * Looks a number up and fills what is still empty. Nothing already typed
   * is overwritten — someone who corrected the title should keep it.
   */
  async function lookupBarcode(ean: string) {
    const clean = ean.trim();
    if (!/^\d{8,14}$/.test(clean)) {
      setBarcodeMessage(t.forms.barcodeInvalid);
      return;
    }
    lastLookup.current = clean;
    setBarcodeMessage("");
    setBarcodeLoading(true);
    try {
      const query = new URLSearchParams({ ean: clean });
      if (collection.mediaType) query.set("mediaType", collection.mediaType);
      const res = await fetch(`/api/barcode?${query}`);
      if (!res.ok) {
        // A number nobody knows is the normal case, not a fault — say so
        // instead of leaving the field looking ignored.
        setBarcodeMessage(res.status === 404 ? t.forms.barcodeNotFound : t.forms.barcodeFailed);
        return;
      }
      const data = await res.json();
      const title = data.title as string | undefined;
      if (title && !form.title.trim()) {
        set("title", title);
        if (collection.mediaType && collection.mediaType !== "CUSTOM") {
          searchMetadata(title);
        }
      }
      if (data.year && !form.year) set("year", data.year);
      if (data.imageUrl && !form.imageUrl) set("imageUrl", data.imageUrl);
      setBarcodeMessage(title ? t.forms.barcodeFound.replace("{source}", data.source ?? "") : t.forms.barcodeNotFound);
    } catch {
      setBarcodeMessage(t.forms.barcodeFailed);
    } finally {
      setBarcodeLoading(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) {
        // Saying nothing here is why a server that cannot write to its uploads
        // directory looked exactly like nothing having happened: the spinner
        // stopped, no image appeared, no reason was given.
        const body = await res.json().catch(() => ({} as { error?: string }));
        setError(body.error ?? t.forms.uploadFailed);
        return;
      }
      const { url } = await res.json();
      // Delete previous upload from disk if it was a local upload
      const prev = form.imageUrl;
      if (prev?.startsWith("/api/uploads/") || prev?.startsWith("/uploads/")) {
        fetch("/api/upload", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: prev }) }).catch(() => {});
      }
      setError("");
      set("imageUrl", url);
    } catch {
      setError(t.forms.uploadFailed);
    } finally {
      setUploading(false);
    }
  }

  // Compared against the state when the dialog opened, not against the
  // record: someone who changes a value and puts it back has nothing to
  // lose and should not be asked.
  const opened = useRef<string>(JSON.stringify(form));
  const [askDiscard, setAskDiscard] = useState(false);

  const hasUnsaved = () => JSON.stringify(form) !== opened.current;

  /** All three ways out go through here, so all three ask. */
  function requestClose() {
    if (hasUnsaved()) { setAskDiscard(true); return; }
    onClose();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (showScanner) return;
      e.preventDefault();
      requestClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, showScanner]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void save(form.collectionStatus);
  }

  /** The status is a parameter because "Auf die Wunschliste" saves the same form with another one. */
  async function save(collectionStatus: string) {
    if (saving) return;
    if (!form.title.trim()) { setError(t.forms.titleRequiredError); return; }
    setSaving(true);
    setError("");

    const body = {
      collectionId,
      title:            form.title.trim(),
      year:             form.year ? parseInt(form.year) : null,
      condition:        form.condition || null,
      itemStatus:       form.itemStatus || null,
      collectionStatus,
      isFavorite:       form.isFavorite,
      location:         form.location || null,
      quantity:         parseInt(form.quantity) || 1,
      barcode:          form.barcode || null,
      description:      form.description || null,
      notes:            form.notes || null,
      purchaseDate:     form.purchaseDate || null,
      purchasePrice:    form.purchasePrice ? parseFloat(form.purchasePrice) : null,
      store:            form.store || null,
      imageUrl:         form.imageUrl || null,
      videoFormat:      form.videoFormat || null,
      ...(selectedMeta ? {
        externalId:     selectedMeta.externalId,
        externalSource: selectedMeta.externalSource,
        metadata:       selectedMeta.metadata,
      } : {}),
      tags: Object.entries(extraTagValues)
        .filter(([, v]) => v)
        .map(([groupId, tagValueId]) => ({ groupId, tagValueId })),
    };

    const url    = item ? `/api/items/${item.id}` : "/api/items";
    const method = item ? "PATCH" : "POST";

    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      // Offline or the server is away: say so instead of leaving the buttons disabled.
      setSaving(false);
      setError(t.common.error);
      return;
    }

    setSaving(false);
    if (!res.ok) { setError((await res.json().catch(() => ({ error: null }))).error ?? t.common.error); return; }
    onSaved(collectionStatus);
  }

  return (
    <>
    {showScanner && (
      <BarcodeScanner
        onDetected={handleBarcodeDetected}
        onClose={() => setShowScanner(false)}
      />
    )}
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}
    >
      <form
        onSubmit={handleSubmit}
        className="relative flex w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl max-h-[92vh] md:max-h-[85vh]"
      >
        {/* Header */}
        <div className="flex flex-none items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h3 className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest flex min-w-0 flex-wrap items-center gap-1.5">
            {item ? t.forms.editItem : (
              <>
                {t.forms.newItem}
                <CategoryIcon icon={collection.icon ?? null} className="h-3.5 w-3.5" />
                {collection.name}
              </>
            )}
          </h3>
          {/* No ✕ beside it: Abbrechen does the same and writes it out.
              Up here the button cannot scroll out of a long form. */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Only when creating (1.20): the wish saves the very same form with
                the status "wishlist". An existing entry keeps the status it has;
                it is changed on its own page. */}
            {!item && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void save("WISHLIST")}
                className="retro-btn rounded-md border border-border px-3 py-2 text-xs text-muted-foreground transition hover:border-primary hover:text-primary-text-strong disabled:opacity-50"
              >
                {t.forms.toWishlist}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition"
            >
              {saving ? t.common.saving : item ? t.forms.update : t.forms.toCollection}
            </button>
          </div>
        </div>

        {/* Scrollable fields */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

          {/* Title + Metadata typeahead */}
          <div ref={metaRef} className="relative">
            <Field label={t.forms.titleRequired}>
              <div className="relative">
                <input
                  required
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="retro-field w-full pr-8"
                  placeholder={
                    collection.mediaType && collection.mediaType !== "CUSTOM"
                      ? t.forms.titlePlaceholderSuggestions
                      : t.forms.titlePlaceholderDefault
                  }
                  autoComplete="off"
                />
                {metaLoading && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                )}
              </div>
            </Field>

            {showMeta && (
              <div className="absolute left-0 top-full z-30 mt-1 w-full rounded-lg border border-border bg-card shadow-2xl p-2 space-y-1 max-h-72 overflow-y-auto">
                {metaLoading && (
                  <div className="flex items-center justify-center py-6">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    <span className="ml-2 text-xs text-muted-foreground">{t.common.searching}</span>
                  </div>
                )}
                {!metaLoading && metaError && (
                  <p className="text-xs text-status-warn-text py-4 text-center px-2">{metaError}</p>
                )}
                {!metaLoading && !metaError && metaResults.length === 0 && (
                  <p className="text-xs text-muted-foreground py-4 text-center">{t.common.noResults}</p>
                )}
                {!metaLoading && (
                  <RegionGroups items={metaResults} renderItem={(r, i, showRegion) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyMetadata(r)}
                    className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-muted transition"
                  >
                    {r.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.imageUrl} alt="" className="w-8 h-10 object-cover rounded shrink-0" />
                    ) : (
                      <div className="w-8 h-10 rounded bg-muted shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground truncate">
                        {r.title}{
                          r.externalSource === "TheGamesDB" && r.metadata?.platform ? ` (${String(r.metadata.platform)})` :
                          r.externalSource === "Discogs"    && r.metadata?.format   ? ` (${String(r.metadata.format)})` :
                          r.externalSource === "TMDB"       && form.videoFormat      ? ` (${form.videoFormat})` :
                          ""
                        }
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {r.year ?? "—"} · {r.externalSource}
                        {showRegion && regionMark(r.region) && (
                          <span className="ml-1.5 rounded border border-border px-1 py-px font-mono text-[9.5px]">{regionMark(r.region)}</span>
                        )}
                      </p>
                      {r.description && (
                        <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{r.description}</p>
                      )}
                    </div>
                  </button>
                  )} />
                )}
              </div>
            )}
          </div>

          {/* Jahr */}
          <Field label={t.forms.year}>
            <input
              type="number" min="1800" max={new Date().getFullYear() + 2}
              value={form.year} onChange={(e) => set("year", e.target.value)}
              className="retro-field w-full"
            />
          </Field>

          {/* Cover */}
          <Field label={t.forms.cover}>
            <div className="flex gap-3 items-start">
              <div ref={pickerRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={searchCovers}
                  title={t.item.clickToSearchCover}
                  className="group relative w-16 h-20 rounded border border-border bg-muted flex items-center justify-center overflow-hidden hover:border-primary transition"
                >
                  {form.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <CategoryIcon icon={collection.icon ?? null} className="h-8 w-8 opacity-20" />
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </button>

                {showCoverPicker && (
                  <div className="absolute left-0 top-[88px] z-30 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-card shadow-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.forms.coverSuggestions}</p>
                      <button type="button" onClick={() => setShowCoverPicker(false)} className="text-muted-foreground hover:text-foreground text-xs">✕</button>
                    </div>
                    {coverLoading && (
                      <div className="flex items-center justify-center py-6">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        <span className="ml-2 text-xs text-muted-foreground">{t.common.searching}</span>
                      </div>
                    )}
                    {!coverLoading && coverResults.length === 0 && (
                      <div className="py-4 text-center space-y-1">
                        <p className="text-xs text-muted-foreground">{t.forms.noCovers}</p>
                        <button type="button" onClick={searchCovers} className="mt-1 text-[10px] text-primary-text-strong hover:underline">{t.forms.searchAgain}</button>
                      </div>
                    )}
                    {!coverLoading && coverResults.length > 0 && (
                      <>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto">
                          <RegionGroups items={coverResults} renderItem={(r, i, showRegion) => (
                            <button
                              key={i}
                              type="button"
                              title={showRegion && regionMark(r.region) ? `${r.label} · ${regionMark(r.region)}` : r.label}
                              onClick={() => { set("imageUrl", r.url); setShowCoverPicker(false); }}
                              className="group relative aspect-[3/4] rounded overflow-hidden border border-border hover:border-primary transition"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={r.url} alt={r.label} className="w-full h-full object-cover"
                                onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }} />
                              <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition" />
                            </button>
                          )} />
                        </div>
                        <p className="text-[9px] text-muted-foreground text-right">
                          {t.forms.source}: {[...new Set(coverResults.map((r) => r.source))].join(", ")}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => set("imageUrl", e.target.value)}
                  className="retro-field w-full"
                  placeholder={t.forms.coverUrlPlaceholder}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="rounded border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition disabled:opacity-50"
                  >
                    {uploading ? t.forms.uploading : t.forms.uploadFile}
                  </button>
                  <button
                    type="button"
                    onClick={searchCovers}
                    className="rounded border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition"
                  >
                    {t.forms.searchBtn}
                  </button>
                  {form.imageUrl && (
                    <button type="button" onClick={() => set("imageUrl", "")} className="text-xs text-destructive-text hover:underline">{t.forms.remove}</button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              </div>
            </div>
          </Field>

          {/* ── Allgemein ─────────────────────────────────────────────── */}
          <div className="space-y-3">
            <p className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest">{t.forms.general}</p>

            {(collection.mediaType === "VIDEO" || collection.mediaType === "FILM" || collection.mediaType === "SERIE") && (
              <Field label={t.forms.mediaType}>
                <div className="flex flex-wrap gap-1.5">
                  {VIDEO_FORMATS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => set("videoFormat", form.videoFormat === f ? "" : f)}
                      className={`rounded-full border px-3 py-1 text-xs transition ${
                        form.videoFormat === f
                          ? "border-primary bg-primary/10 text-primary-text"
                          : "border-border text-muted-foreground hover:border-primary hover:text-primary-text-strong"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </Field>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t.forms.condition}>
                <select value={form.condition} onChange={(e) => set("condition", e.target.value)} className="retro-field w-full">
                  <option value="">—</option>
                  {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </Field>
              <Field label={t.forms.status}>
                <select value={form.itemStatus} onChange={(e) => set("itemStatus", e.target.value)} className="retro-field w-full">
                  <option value="">—</option>
                  {ITEM_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </Field>
            </div>

            <Field label={t.forms.barcode}>
              <div className="flex gap-1.5">
                <input
                  value={form.barcode}
                  inputMode="numeric"
                  onChange={(e) => { set("barcode", e.target.value); setBarcodeMessage(""); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      // Enter in a field inside a form submits it otherwise,
                      // which would save a half-filled entry.
                      e.preventDefault();
                      void lookupBarcode(form.barcode);
                    }
                  }}
                  className="retro-field min-w-0 flex-1 font-mono"
                />
                <button
                  type="button"
                  onClick={() => void lookupBarcode(form.barcode)}
                  disabled={barcodeLoading || form.barcode.trim().length === 0}
                  title={t.forms.searchBarcode}
                  aria-label={t.forms.searchBarcode}
                  className="tap-target grid shrink-0 place-items-center rounded border border-border px-2 text-muted-foreground hover:border-primary hover:text-primary-text-strong transition disabled:opacity-50"
                >
                  {barcodeLoading ? (
                    <span className="h-4 w-4 inline-block animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowScanner(true)}
                  disabled={barcodeLoading}
                  title={t.forms.scanBarcode}
                  aria-label={t.forms.scanBarcode}
                  className="tap-target grid shrink-0 place-items-center rounded border border-border px-2 text-muted-foreground hover:border-primary hover:text-primary-text-strong transition disabled:opacity-50"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12v.01M12 4h.01M4 4h4v4H4V4zm12 0h4v4h-4V4zM4 16h4v4H4v-4z" />
                  </svg>
                </button>
              </div>
              {barcodeMessage && (
                <p className="mt-1 text-xs text-muted-foreground">{barcodeMessage}</p>
              )}
            </Field>

            <Field label={t.forms.location}>
              <select value={form.location} onChange={(e) => set("location", e.target.value)} className="retro-field w-full">
                <option value="">—</option>
                {(tagGroups.find((g) => g.name === "Lagerort")?.values ?? []).map((v) => (
                  <option key={v.id} value={v.value}>{v.value}</option>
                ))}
              </select>
            </Field>
          </div>

          {/* ── Kauf ─────────────────────────────────────────────────── */}
          <div className="space-y-3">
            <p className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest">{t.forms.purchase}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t.forms.purchasePrice}>
                {/* The currency sits in the field rather than in the label:
                    a bare 24,55 is a number, not a price. It stands right
                    after the digits, as the price is written: 24,55 €. */}
                <div className="relative">
                  <input
                    ref={priceRef}
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={form.purchasePrice}
                    onChange={(e) => set("purchasePrice", e.target.value)}
                    className="retro-field w-full pr-8"
                  />
                  <TrailingUnit inputRef={priceRef} text={form.purchasePrice || "0,00"} unit="€" />
                </div>
              </Field>
              <Field label={t.forms.purchaseDate}>
                <DateField
                  value={form.purchaseDate}
                  onChange={(iso) => set("purchaseDate", iso)}
                  pickerLabel={t.forms.pickDate}
                />
              </Field>
            </div>

            <Field label={t.forms.purchasedAt}>
              <select value={form.store} onChange={(e) => set("store", e.target.value)} className="retro-field w-full">
                <option value="">—</option>
                {(tagGroups.find((g) => g.name === "Shops")?.values ?? []).map((v) => (
                  <option key={v.id} value={v.value}>{v.value}</option>
                ))}
              </select>
            </Field>
          </div>

          {/* ── Sammlungs-Felder ─────────────────────────────────────── */}
          {(() => {
            const extraGroups = (collection.tagGroups ?? [])
              .map((ctg) => tagGroups.find((g) => g.id === ctg.groupId))
              .filter((g): g is TagGroup => !!g && !STANDARD_GROUP_NAMES.includes(g.name));
            if (collection.fields.length === 0 && extraGroups.length === 0) return null;
            return (
              <div className="space-y-3">
                <p className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest flex items-center gap-1.5">
                  <CategoryIcon icon={collection.icon ?? null} className="h-3.5 w-3.5" />
                  {collection.name}
                </p>
                {extraGroups.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {extraGroups.map((g) => (
                      <Field key={g.id} label={g.name}>
                        <select
                          value={extraTagValues[g.id] ?? ""}
                          onChange={(e) => setExtraTagValues((v) => ({ ...v, [g.id]: e.target.value }))}
                          className="retro-field w-full"
                        >
                          <option value="">—</option>
                          {g.values.map((v) => (
                            <option key={v.id} value={v.id}>{v.value}</option>
                          ))}
                        </select>
                      </Field>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* ── Notizen ──────────────────────────────────────────────── */}
          <div className="space-y-3">
            <p className="font-heading text-[10px] text-primary-text-strong uppercase tracking-widest">{t.forms.notes}</p>
            <Field label={t.forms.description}>
              <textarea
                value={form.description} onChange={(e) => set("description", e.target.value)}
                rows={2}
                className="retro-field w-full resize-none"
                placeholder={t.forms.descriptionPlaceholder}
              />
            </Field>
            <Field label={t.forms.notes}>
              <textarea
                value={form.notes} onChange={(e) => set("notes", e.target.value)}
                rows={2}
                className="retro-field w-full resize-none"
                placeholder={t.forms.notesPlaceholder}
              />
            </Field>
          </div>

          {/* Favorite */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={form.isFavorite} onChange={(e) => set("isFavorite", e.target.checked)} className="rounded" />
            <span className="text-sm text-muted-foreground">{t.forms.markAsFavorite}</span>
          </label>

          {error && <p className="text-xs text-destructive-text">{error}</p>}
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t border-border px-5 py-4 shrink-0">
          <button type="button" onClick={requestClose} className="flex-1 retro-btn rounded-md border border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground transition">
            {t.common.cancel}
          </button>
        </div>
        {/* Inside the dialog, not a second modal: the named buttons say
            what happens, so the question above need not be re-read. */}
        {askDiscard && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/70 p-4">
            <div className="w-full max-w-xs rounded-lg border border-border bg-card p-4 space-y-3">
              <p className="text-sm text-foreground">{t.forms.discardQuestion}</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setAskDiscard(false)}
                  className="flex-1 retro-btn rounded-md border border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground transition"
                >
                  {t.forms.discardBack}
                </button>
                <button
                  type="button"
                  onClick={() => { setAskDiscard(false); onClose(); }}
                  className="retro-btn flex-1 rounded-md bg-destructive px-3 py-2 text-xs font-medium text-destructive-foreground uppercase tracking-wider hover:opacity-90 transition"
                >
                  {t.forms.discardConfirm}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
