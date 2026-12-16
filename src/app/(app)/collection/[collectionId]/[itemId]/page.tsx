"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { formatDate, formatPrice, isoToDE, deToISO } from "@/lib/format";
import { profitOf } from "@/lib/stats/sales";
import { SoldChip } from "@/components/ui/SoldChip";
import { WishChip } from "@/components/ui/WishChip";
import { CONDITION_COLORS } from "@/components/views/types";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { useTranslations } from "@/components/LanguageProvider";
import { DangerZone } from "@/components/ui/DangerZone";
import { DateField } from "@/components/ui/DateField";
import { CardPanel } from "@/components/ui/CardPanel";
import { TabBar } from "@/components/ui/TabBar";
import { useTabParam } from "@/hooks/useTabParam";
import { ITEM_TABS } from "@/lib/tabs/pageTabs";
import { TrailingUnit } from "@/components/ui/TrailingUnit";
import { useDeleteImpact } from "@/components/ui/useDeleteImpact";
import { RegionGroups, useRegionMark, type RegionTagged } from "@/components/items/RegionGroups";
import { errorText } from "@/lib/api/errorText";
import type { Translations } from "@/lib/i18n";

// ── Types ─────────────────────────────────────────────────────────────────────
type Field = { id: string; name: string; fieldKey: string; fieldType: string; options: string[]; required: boolean };
type Collection = {
  id: string;
  name: string;
  icon: string | null;
  mediaType: string;
  gradingEnabled: boolean;
  fields: Field[];
  tagGroups: Array<{ groupId: string; showInView: boolean }>;
};
type CustomField = { value: string; field: { id: string; name: string; fieldKey: string; fieldType: string; options: string[] } };
type TagValue = { id: string; value: string };
type TagGroup = { id: string; name: string; order: number; values: TagValue[] };
type ItemTagLink = {
  tagValueId: string;
  groupId: string;
  tagValue: { id: string; value: string };
  tagGroup: { id: string; name: string };
};
type ItemDetail = {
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
  /** The sale (1.19), only while the status is sold. Decimals arrive as text. */
  soldPrice: number | string | null;
  soldDate: string | null;
  store: string | null;
  rating: number | null;
  videoFormat: string | null;
  externalId: string | null;
  externalSource: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  images: Array<{ id: string; url: string | null; filePath: string | null; isPrimary: boolean; order: number }>;
  tags: ItemTagLink[];
  customFields: CustomField[];
  grading: GradingInfo | null;
  collection: Collection;
};

type GradingInfo = { id: string; service: string; score: string; gradedAt: string | null; caseImagePath: string | null };
type CoverResult = { url: string; label: string; source: string } & RegionTagged;

const STANDARD_GROUP_NAMES = ["Shops", "Lagerort"];

function getImageUrl(item: ItemDetail) {
  const primary = item.images.find((i) => i.isPrimary) ?? item.images[0];
  return primary?.url ?? primary?.filePath ?? null;
}

function toDateInput(val: string | null | undefined): string {
  if (!val) return "";
  try { return new Date(val).toISOString().split("T")[0]; } catch { return ""; }
}

// ── Save-state acknowledgement ───────────────────────────────────────────────
// Codebook product-standards.md, "Feldänderung — visuelle Quittierung":
// idle → saving → saved (auto-clears after 1500ms) → idle, or error, which
// stays put until the next interaction. The frame itself is the receipt, so
// no toast is needed.
type SaveState = "idle" | "saving" | "saved" | "error";

function useSaveState() {
  const [state, setState] = useState<SaveState>("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelReset() {
    if (resetTimer.current) {
      clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }
  }

  // Without this an older pending reset would wipe the state of a newer save,
  // and a timer could fire after the field is gone.
  useEffect(() => cancelReset, []);

  async function track(save: () => Promise<void>) {
    cancelReset();
    setState("saving");
    try {
      await save();
      setState("saved");
      resetTimer.current = setTimeout(() => setState("idle"), 1500);
    } catch (error) {
      console.error("[inline-save]", error);
      setState("error");
    }
  }

  function clear() {
    cancelReset();
    setState("idle");
  }

  return { state, track, clear };
}

function saveStateClass(state: SaveState, focused: boolean): string {
  if (state === "saving") return "inline-field-saving";
  if (focused) return "";
  if (state === "saved") return "inline-field-saved";
  if (state === "error") return "inline-field-error";
  return "";
}

// ── InlineEditableField ──────────────────────────────────────────────────────
function InlineEditableField({
  label, value, type = "text", options, placeholder, suffix, onSave,
}: {
  label: string;
  value: string | null | undefined;
  type?: "text" | "number" | "date" | "select" | "textarea";
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  /** Unit shown inside the field, right after the value. A bare 24,55 is a number, not a price. */
  suffix?: string;
  onSave: (value: string | null) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value ?? "");
  const [focused, setFocused] = useState(false);
  const { state, track, clear } = useSaveState();
  // Measured by the unit that follows the value (TrailingUnit).
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!focused) setDraft(value ?? ""); }, [value, focused]);

  const handleFocus = () => { setFocused(true); clear(); };
  const handleBlur = async () => {
    setFocused(false);
    const nv = draft.trim() || null;
    const ov = (value ?? "").trim() || null;
    if (nv === ov) return;
    await track(() => onSave(nv));
  };

  const cls = ["inline-field-idle", saveStateClass(state, focused)].filter(Boolean).join(" ");
  const labelEl = label ? (
    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</dt>
  ) : null;

  if (type === "select" && options) {
    return (
      <div className="space-y-1">
        {labelEl}
        <dd>
          <select className={cls} value={draft} onChange={(e) => { setDraft(e.target.value); clear(); }} onFocus={handleFocus} onBlur={handleBlur}>
            <option value="">—</option>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </dd>
      </div>
    );
  }

  if (type === "textarea") {
    return (
      <div className="space-y-1">
        {labelEl}
        <dd>
          <textarea className={cls} value={draft} rows={3} placeholder={placeholder ?? ""} onChange={(e) => { setDraft(e.target.value); clear(); }} onFocus={handleFocus} onBlur={handleBlur} />
        </dd>
      </div>
    );
  }

  const inputEl = (
    <input
      ref={inputRef}
      type={type}
      className={suffix ? `${cls} pr-8` : cls}
      value={draft}
      placeholder={placeholder ?? ""}
      onChange={(e) => { setDraft(e.target.value); clear(); }}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );

  return (
    <div className="space-y-1">
      {labelEl}
      <dd>
        {suffix ? (
          <div className="relative">
            {inputEl}
            <TrailingUnit inputRef={inputRef} text={draft || placeholder || ""} unit={suffix} />
          </div>
        ) : inputEl}
      </dd>
    </div>
  );
}

// ── InlineYearField ──────────────────────────────────────────────────────────
function InlineYearField({ value, onSave }: { value: number | null; onSave: (v: string | null) => Promise<void> }) {
  const [draft, setDraft] = useState(value?.toString() ?? "");
  const [focused, setFocused] = useState(false);
  const { state, track, clear } = useSaveState();
  useEffect(() => { if (!focused) setDraft(value?.toString() ?? ""); }, [value, focused]);
  async function handleBlur() {
    setFocused(false);
    const nv = draft.trim() || null;
    const ov = value?.toString() ?? null;
    if (nv === ov) return;
    await track(() => onSave(nv));
  }
  return (
    <input type="number" value={draft} placeholder="Jahr"
      className={["text-sm text-muted-foreground bg-transparent inline-field-idle", saveStateClass(state, focused)].filter(Boolean).join(" ")}
      onChange={(e) => { setDraft(e.target.value); clear(); }}
      onFocus={() => { setFocused(true); clear(); }}
      onBlur={handleBlur}
    />
  );
}

// ── InlineTitleField ─────────────────────────────────────────────────────────
function InlineTitleField({ value, onSave }: { value: string; onSave: (v: string) => Promise<void> }) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const { state, track, clear } = useSaveState();
  useEffect(() => { if (!focused) setDraft(value); }, [value, focused]);
  async function handleBlur() {
    setFocused(false);
    if (draft.trim() && draft.trim() !== value) await track(() => onSave(draft.trim()));
  }
  return (
    <input type="text" value={draft}
      className={["text-lg font-semibold bg-transparent w-full leading-tight inline-field-idle", saveStateClass(state, focused)].filter(Boolean).join(" ")}
      onChange={(e) => { setDraft(e.target.value); clear(); }}
      onFocus={() => { setFocused(true); clear(); }}
      onBlur={handleBlur}
    />
  );
}

// ── InlineDateField ───────────────────────────────────────────────────────────
function InlineDateField({ label, value, onSave }: { label: string; value: string | null | undefined; onSave: (v: string | null) => Promise<void> }) {
  const { t } = useTranslations();
  const [draft, setDraft] = useState(isoToDE(value ?? ""));
  const [focused, setFocused] = useState(false);
  const { state, track, clear } = useSaveState();
  useEffect(() => { if (!focused) setDraft(isoToDE(value ?? "")); }, [value, focused]);
  const cls = ["inline-field-idle", saveStateClass(state, focused)].filter(Boolean).join(" ");
  async function commitSave() {
    const nv = deToISO(draft);
    const ov = (value ?? "") || null;
    if (nv === ov) return;
    await track(() => onSave(nv));
  }
  return (
    <div className="space-y-1">
      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd>
        <div className="relative"
          onFocus={() => { setFocused(true); clear(); }}
          onBlur={async (e) => { if (e.currentTarget.contains(e.relatedTarget as Node)) return; setFocused(false); await commitSave(); }}
        >
          <DateField
            value={deToISO(draft) ?? ""}
            onChange={(iso) => { setDraft(isoToDE(iso)); clear(); }}
            className={cls}
            pickerLabel={t.item.pickDate}
          />
        </div>
      </dd>
    </div>
  );
}

// ── TagGroupDropdown ──────────────────────────────────────────────────────────
function TagGroupDropdown({ group, selectedValueId, onSelect, noValuesLabel }: { group: TagGroup; selectedValueId: string | undefined; onSelect: (groupId: string, tagValueId: string | null) => Promise<void>; noValuesLabel: string }) {
  const [localValue, setLocalValue] = useState(selectedValueId ?? "");
  const [focused, setFocused] = useState(false);
  const { state, track, clear } = useSaveState();
  useEffect(() => { if (!focused) setLocalValue(selectedValueId ?? ""); }, [selectedValueId, focused]);
  const cls = ["inline-field-idle", saveStateClass(state, focused)].filter(Boolean).join(" ");
  if (group.values.length === 0) {
    return (
      <div className="space-y-1">
        <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{group.name}</dt>
        <dd className="text-xs text-muted-foreground/60 italic">{noValuesLabel}</dd>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{group.name}</dt>
      <dd>
        <select className={cls} value={localValue} onFocus={() => { setFocused(true); clear(); }}
          onChange={(e) => { setLocalValue(e.target.value); clear(); }}
          onBlur={async () => { setFocused(false); const nv = localValue || null; const ov = selectedValueId ?? null; if (nv === ov) return; await track(() => onSelect(group.id, nv)); }}
        >
          <option value="">—</option>
          {group.values.map((v) => <option key={v.id} value={v.id}>{v.value}</option>)}
        </select>
      </dd>
    </div>
  );
}

// ── Constants ─────────────────────────────────────────────────────────────────
// Localized option lists are built from the translations inside the component.
const CONDITION_KEYS = ["MINT", "VERY_GOOD", "GOOD", "USED", "POOR"] as const;
const ITEM_STATUS_KEYS = ["OPENED", "CIB", "SEALED", "GRADED"] as const;

const META_ORDER: Record<string, string[]> = {
  TheGamesDB:  ["platform", "publisher", "developer", "genre", "rating", "overview"],
  Discogs:     ["artist", "releaseTitle", "format", "label", "genre", "barcode"],
  TMDB:        ["localizedTitle", "originalTitle", "director", "cast", "genres", "runtime", "fsk", "imdbRating", "studio", "overview"],
  "TMDB-TV":   ["localizedTitle", "originalTitle", "creator", "cast", "genres", "numberOfSeasons", "numberOfEpisodes", "episodeRuntime", "firstAirDate", "fsk", "imdbRating", "network", "overview"],
  OpenLibrary: ["author", "publisher", "isbn", "pages", "language", "genre", "description"],
  ComicVine:   ["series", "issueNumber", "writer", "artist", "overview"],
  MangaDex:    ["originalTitle", "author", "artist", "demographic", "genres", "status", "overview"],
};

type TrackEntry = { pos: string; title: string; dur: string };

function MetaDataContent({ source, metadata, t, onImageClick }: { source: string | null; metadata: Record<string, unknown> | null; t: Translations; onImageClick?: (url: string) => void }) {
  if (!source || !metadata || Object.keys(metadata).length === 0) return null;

  const metaLabels = t.item.metaLabels as Record<string, string>;
  const FULL_WIDTH_KEYS = new Set(["overview", "description"]);
  const order = META_ORDER[source] ?? Object.keys(metadata).filter((k) => k !== "backCover" && k !== "tracklist");
  const entries = order
    .map((key) => ({ key, label: metaLabels[key] ?? key, value: metadata[key] }))
    .filter(({ key, value }) => !FULL_WIDTH_KEYS.has(key) && key !== "tracklist" && value !== null && value !== undefined && value !== "" && !(Array.isArray(value) && value.length === 0));

  if (entries.length === 0) return null;

  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
      {entries.map(({ key, label, value }) => {
        const wide = key === "cast";
        return (
          <div key={key} className={wide ? "col-span-2" : ""}>
            <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</dt>
            <dd className={`text-sm text-foreground mt-0.5 ${wide ? "text-xs leading-relaxed" : "truncate"}`}>
              {String(value)}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ItemDetailPage() {
  const { collectionId, itemId } = useParams<{ collectionId: string; itemId: string }>();
  const router = useRouter();
  const { t, locale } = useTranslations();
  const regionMark = useRegionMark();
  const CONDITIONS = CONDITION_KEYS.map((value) => ({ value, label: t.item.conditionsLong[value] }));
  const ITEM_STATUSES = ITEM_STATUS_KEYS.map((value) => ({ value, label: t.item.statuses[value] }));

  const [item, setItem]             = useState<ItemDetail | null>(null);
  const [tab, setTab]               = useTabParam(ITEM_TABS);
  const [tagGroups, setTagGroups]   = useState<TagGroup[]>([]);
  const [loading, setLoading]       = useState(true);
  const [deleting, setDeleting]     = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  const [deleteImageId, setDeleteImageId] = useState<string | null>(null);
  const [confirmGradingDel, setConfirmGradingDel] = useState(false);
  const [confirmCasePhotoDel, setConfirmCasePhotoDel] = useState(false);
  const [saleOpen, setSaleOpen] = useState(false);
  const [saleForm, setSaleForm] = useState({ price: "", date: "" });
  const [saleBusy, setSaleBusy] = useState(false);
  const [saleError, setSaleError] = useState("");
  // Wish granted (1.20): the price and date asked when "Gekauft" is pressed, and what to put back on "Rückgängig".
  const [buyOpen, setBuyOpen] = useState(false);
  const [buyForm, setBuyForm] = useState({ price: "", date: "" });
  const [buyBusy, setBuyBusy] = useState(false);
  const [buyError, setBuyError] = useState("");
  // Back to a wish (1.21): asked first, because the entry then leaves the stock, the total value and the statistics.
  const [wishAsk, setWishAsk] = useState(false);
  const [justBought, setJustBought] = useState<{ price: number | null; date: string | null } | null>(null);
  const [saleUndoAsk, setSaleUndoAsk] = useState(false);
  const [casePhotoBusy, setCasePhotoBusy] = useState(false);
  const [casePhotoError, setCasePhotoError] = useState("");
  const casePhotoRef = useRef<HTMLInputElement>(null);

  const itemImpact = useDeleteImpact(confirmDel ? { type: "item", id: itemId } : null);
  const [gradingEdit, setGradingEdit] = useState(false);
  const [gradingForm, setGradingForm] = useState({ service: "", score: "", gradedAt: "" });
  const [gradingSaving, setGradingSaving] = useState(false);
  const [coverResults, setCoverResults]   = useState<CoverResult[]>([]);
  const [coverLoading, setCoverLoading]   = useState(false);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [refetching, setRefetching]       = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState("");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const pickerRef     = useRef<HTMLDivElement>(null);
  const fileRef       = useRef<HTMLInputElement>(null);
  const extraFileRef  = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLightboxUrl(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxUrl]);

  const load = useCallback(async () => {
    setLoading(true);
    const [itemRes, groupsRes] = await Promise.all([
      fetch(`/api/items/${itemId}`),
      fetch("/api/tags"),
    ]);
    if (itemRes.ok) setItem(await itemRes.json());
    if (groupsRes.ok) setTagGroups(await groupsRes.json());
    setLoading(false);
  }, [itemId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (item) setImageUrlDraft(getImageUrl(item) ?? ""); }, [item]);
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowCoverPicker(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Throws on failure so callers can show it. Previously the response was
  // ignored entirely: a rejected save left the optimistic update on screen
  // and the user believed the change had stuck.
  async function patch(body: Record<string, unknown>) {
    const res = await fetch(`/api/items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Speichern fehlgeschlagen (${res.status})`);
  }

  function openGradingEdit() {
    const g = item?.grading;
    setGradingForm({
      service: g?.service ?? "",
      score:   g?.score ?? "",
      gradedAt: g?.gradedAt ? new Date(g.gradedAt).toISOString().split("T")[0] : "",
    });
    setGradingEdit(true);
  }

  async function saveGrading() {
    if (!gradingForm.service.trim() || !gradingForm.score.trim()) return;
    setGradingSaving(true);
    const res = await fetch(`/api/items/${itemId}/grading`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service: gradingForm.service, score: gradingForm.score, gradedAt: gradingForm.gradedAt || null }),
    });
    if (res.ok) {
      const g: GradingInfo = await res.json();
      setItem((p) => p ? { ...p, grading: g } : p);
      setGradingEdit(false);
    }
    setGradingSaving(false);
  }

  /** A wish granted (1.20): the entry becomes stock. Price and date are optional; the server checks them. */
  async function saveBought() {
    if (!item) return;
    setBuyBusy(true);
    setBuyError("");
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectionStatus: "OWNED",
          purchasePrice: buyForm.price.trim() === "" ? null : buyForm.price.trim().replace(",", "."),
          purchaseDate: buyForm.date || null,
        }),
      });
      if (!res.ok) throw new Error(await errorText(res, t.item.wishError));
      const saved: { purchasePrice?: unknown; purchaseDate?: unknown } = await res.json();
      const price = typeof saved.purchasePrice === "string" || typeof saved.purchasePrice === "number" ? Number(saved.purchasePrice) : null;
      const date = typeof saved.purchaseDate === "string" ? saved.purchaseDate : null;
      setJustBought({ price: item.purchasePrice, date: item.purchaseDate });
      setItem((p) => (p ? { ...p, collectionStatus: "OWNED", purchasePrice: price, purchaseDate: date } : p));
      setBuyOpen(false);
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : t.item.wishError);
    } finally {
      setBuyBusy(false);
    }
  }

  /** An owned entry becomes a wish again (1.21). Price and date of the purchase stay on it. */
  async function setBackToWish() {
    setBuyBusy(true);
    setBuyError("");
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionStatus: "WISHLIST" }),
      });
      if (!res.ok) throw new Error(await errorText(res, t.item.wishError));
      setItem((p) => (p ? { ...p, collectionStatus: "WISHLIST" } : p));
      setJustBought(null);
      setWishAsk(false);
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : t.item.wishError);
    } finally {
      setBuyBusy(false);
    }
  }

  /** Takes the purchase back: the entry is a wish again, with the price and date it had before. */
  async function undoBought() {
    if (!justBought) return;
    setBuyBusy(true);
    setBuyError("");
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectionStatus: "WISHLIST",
          purchasePrice: justBought.price,
          purchaseDate: justBought.date,
        }),
      });
      if (!res.ok) throw new Error(await errorText(res, t.item.wishError));
      setItem((p) => (p ? { ...p, collectionStatus: "WISHLIST", purchasePrice: justBought.price, purchaseDate: justBought.date } : p));
      setJustBought(null);
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : t.item.wishError);
    } finally {
      setBuyBusy(false);
    }
  }

  /** Selling and taking back (1.19): saved at once. The server decides what the sale may hold. */
  async function saveSale() {
    setSaleBusy(true);
    setSaleError("");
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectionStatus: "SOLD",
          soldPrice: saleForm.price.trim() === "" ? null : saleForm.price.trim().replace(",", "."),
          soldDate: saleForm.date || null,
        }),
      });
      if (!res.ok) throw new Error(await errorText(res, t.item.saleError));
      const saved: { soldPrice?: unknown; soldDate?: unknown } = await res.json();
      setItem((p) => (p ? {
        ...p,
        collectionStatus: "SOLD",
        soldPrice: typeof saved.soldPrice === "string" || typeof saved.soldPrice === "number" ? saved.soldPrice : null,
        soldDate: typeof saved.soldDate === "string" ? saved.soldDate : null,
      } : p));
      setSaleOpen(false);
    } catch (e) {
      setSaleError(e instanceof Error ? e.message : t.item.saleError);
    } finally {
      setSaleBusy(false);
    }
  }

  async function undoSale() {
    setSaleBusy(true);
    setSaleError("");
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionStatus: "OWNED" }),
      });
      if (!res.ok) throw new Error(await errorText(res, t.item.saleError));
      setItem((p) => (p ? { ...p, collectionStatus: "OWNED", soldPrice: null, soldDate: null } : p));
      setSaleUndoAsk(false);
    } catch (e) {
      setSaleError(e instanceof Error ? e.message : t.item.saleError);
    } finally {
      setSaleBusy(false);
    }
  }

  /** Photo of the grading case (1.17): saved at once, like the other switches of the page. */
  async function uploadCasePhoto(file: File) {
    setCasePhotoBusy(true);
    setCasePhotoError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/items/${itemId}/grading/photo`, { method: "POST", body });
      if (!res.ok) throw new Error(await errorText(res, t.item.gradingPhotoError));
      const data: unknown = await res.json();
      const path = typeof data === "object" && data !== null ? (data as { caseImagePath?: unknown }).caseImagePath : null;
      if (typeof path !== "string") throw new Error(t.item.gradingPhotoError);
      setItem((p) => (p && p.grading ? { ...p, grading: { ...p.grading, caseImagePath: path } } : p));
    } catch (e) {
      setCasePhotoError(e instanceof Error ? e.message : t.item.gradingPhotoError);
    } finally {
      setCasePhotoBusy(false);
    }
  }

  async function removeCasePhoto() {
    const res = await fetch(`/api/items/${itemId}/grading/photo`, { method: "DELETE" });
    if (!res.ok) throw new Error(await errorText(res, t.common.error));
    setItem((p) => (p && p.grading ? { ...p, grading: { ...p.grading, caseImagePath: null } } : p));
    setConfirmCasePhotoDel(false);
  }

  async function deleteGrading() {
    const res = await fetch(`/api/items/${itemId}/grading`, { method: "DELETE" });
    if (!res.ok) throw new Error(await errorText(res, t.common.error));
    setItem((prev) => (prev ? { ...prev, grading: null } : prev));
    setGradingEdit(false);
    setConfirmGradingDel(false);
  }

  async function handleRefetch() {
    setRefetching(true);
    try {
      const res = await fetch(`/api/items/${itemId}/refetch`, { method: "POST" });
      if (res.ok) {
        const updated = await res.json();
        setItem(updated);
      } else {
        const d = await res.json().catch(() => ({}));
        alert((d as { error?: string }).error ?? t.item.fetchError);
      }
    } catch {
      alert(t.item.networkError);
    } finally {
      setRefetching(false);
    }
  }

  async function saveCoverUrl(url: string | null) {
    const next = url || null;
    setImageUrlDraft(next ?? "");
    setItem((p) => {
      if (!p) return p;
      const nonPrimary = p.images.filter((i) => !i.isPrimary);
      return {
        ...p,
        images: [
          ...(next ? [{ id: "_tmp_primary", url: next, filePath: null, isPrimary: true, order: 0 }] : []),
          ...nonPrimary,
        ],
      };
    });
    const res = await fetch(`/api/items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl: next }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItem((p) => p ? { ...p, images: updated.images } : p);
    }
  }

  async function removeBackCover() {
    if (!item?.metadata) return;
    const { backCover: _bc, ...rest } = item.metadata;
    setItem((p) => p ? { ...p, metadata: rest } : p);
    await patch({ metadata: rest });
  }

  async function addExtraImage(url: string) {
    const res = await fetch(`/api/items/${itemId}/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    if (res.ok) {
      const newImage = await res.json();
      setItem((p) => p ? { ...p, images: [...p.images, newImage] } : p);
    }
  }

  // An image deletion takes the file from disk, so it is as irreversible
  // as any other and gets the same dialog.
  async function removeExtraImage() {
    if (!deleteImageId) return;
    const res = await fetch(`/api/items/${itemId}/images/${deleteImageId}`, { method: "DELETE" });
    if (!res.ok) throw new Error(await errorText(res, t.common.error));
    setItem((prev) =>
      prev ? { ...prev, images: prev.images.filter((img) => img.id !== deleteImageId) } : prev,
    );
    setDeleteImageId(null);
  }

  async function handleExtraImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    setUploading(false);
    if (res.ok) { const { url } = await res.json(); await addExtraImage(url); }
    if (extraFileRef.current) extraFileRef.current.value = "";
  }

  async function searchCovers() {
    if (!item?.title.trim()) return;
    setShowCoverPicker(true);
    setCoverLoading(true);
    setCoverResults([]);
    const p = new URLSearchParams({ title: item.title.trim(), mediaType: item.collection.mediaType ?? "CUSTOM", collectionId });
    try {
      const res = await fetch(`/api/cover-search?${p}`);
      if (res.ok) setCoverResults(await res.json());
    } finally {
      setCoverLoading(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    setUploading(false);
    if (res.ok) { const { url } = await res.json(); await saveCoverUrl(url); }
  }

  async function saveField(key: string, raw: string | null) {
    let value: unknown = raw;
    if (["year", "quantity"].includes(key)) value = raw ? parseInt(raw, 10) : null;
    if (key === "purchasePrice") value = raw ? parseFloat(raw) : null;
    setItem((p) => p ? { ...p, [key]: value } : p);
    await patch({ [key]: value });
  }

  async function saveCustomField(fieldId: string, value: string | null) {
    setItem((p) => {
      if (!p) return p;
      const customFields = p.customFields.map((cf) => cf.field.id === fieldId ? { ...cf, value: value ?? "" } : cf);
      return { ...p, customFields };
    });
    await patch({ customFields: [{ fieldId, value }] });
  }

  async function setGroupTag(groupId: string, tagValueId: string | null) {
    if (!item) return;
    const otherTags = item.tags.filter((t) => t.groupId !== groupId);
    const grp = tagGroups.find((g) => g.id === groupId);
    const tv = tagValueId ? grp?.values.find((v) => v.id === tagValueId) : null;
    const newTags: ItemTagLink[] = tagValueId && tv
      ? [...otherTags, { tagValueId, groupId, tagValue: { id: tagValueId, value: tv.value }, tagGroup: { id: groupId, name: grp?.name ?? "" } }]
      : otherTags;
    setItem((p) => (p ? { ...p, tags: newTags } : p));
    await patch({ tags: newTags.map((t) => ({ tagValueId: t.tagValueId, groupId: t.groupId })) });
  }

  async function toggleFavorite() {
    if (!item) return;
    const next = !item.isFavorite;
    setItem((p) => p ? { ...p, isFavorite: next } : p);
    await patch({ isFavorite: next });
  }

  async function handleDelete() {
    const res = await fetch(`/api/items/${itemId}`, { method: "DELETE" });
    // Checked before leaving: the page used to navigate away whatever the
    // server answered, so a refused deletion looked like a successful one.
    if (!res.ok) throw new Error(await errorText(res, t.common.error));
    router.push(`/collection/${collectionId}`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!item) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground text-sm">{t.item.notFound}</p>
        <Link href={`/collection/${collectionId}`} className="mt-3 text-xs text-primary-text-strong hover:underline block">{t.common.back}</Link>
      </div>
    );
  }

  const category  = item.collection;
  const imageUrl  = getImageUrl(item);
  const backCoverUrl  = typeof item.metadata?.backCover === "string" ? item.metadata.backCover : null;
  const extraImages   = item.images.filter((i) => !i.isPrimary);
  const shopsGroup    = tagGroups.find((g) => g.name === "Shops");
  const lagerortGroup = tagGroups.find((g) => g.name === "Lagerort");
  const assignedGroupIds = new Set(category.tagGroups.map((tg) => tg.groupId));
  const extraGroups = tagGroups.filter((g) => !STANDARD_GROUP_NAMES.includes(g.name) && assignedGroupIds.has(g.id));

  return (
    <div className="max-w-3xl space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/dashboard" className="tap-link hover:text-primary-text-strong transition">{t.item.breadcrumbCollections}</Link>
        <span>/</span>
        <Link href={`/collection/${collectionId}`} className="tap-link hover:text-primary-text-strong transition flex items-center gap-1">
          <CategoryIcon icon={category.icon} className="h-3.5 w-3.5" />
          {item.collection.name}
        </Link>
        <span>/</span>
        <span className="text-foreground truncate max-w-[200px]">{item.title}</span>
      </nav>

      {/* Main card */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-0">
          {/* Cover */}
          <div className="sm:w-48 shrink-0 flex flex-col">
            {/* Main cover */}
            <div className="relative flex-1 bg-muted flex items-center justify-center" style={{ minHeight: 200 }}>
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt={item.title} className="w-full h-full object-cover cursor-zoom-in hover:opacity-90 transition" style={{ maxHeight: 280 }} onClick={() => setLightboxUrl(imageUrl)} />
              ) : (
                <CategoryIcon icon={category.icon} className="h-16 w-16 opacity-20" />
              )}
              {item.condition && (
                <span className={`absolute top-2 left-2 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase ${CONDITION_COLORS[item.condition] ?? ""}`}>
                  {t.conditions[item.condition as keyof typeof t.conditions] ?? item.condition}
                </span>
              )}
              <button onClick={toggleFavorite} className={`tap-target absolute top-1 right-1 grid place-items-center text-lg transition ${item.isFavorite ? "opacity-100" : "opacity-30 hover:opacity-60"}`} title={item.isFavorite ? t.item.removeFromFavorites : t.item.addToFavorites}>
                ❤️
              </button>
            </div>

            {/* Extra images strip */}
            <div className="border-t border-border bg-muted/30 p-1.5 flex flex-wrap gap-1 items-start">
              {backCoverUrl && (
                <div className="relative group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={backCoverUrl} alt="Backcover" className="h-14 w-auto object-cover rounded border border-border cursor-zoom-in hover:opacity-90 transition" style={{ maxWidth: 44 }} onClick={() => setLightboxUrl(backCoverUrl)} />
                  <button onClick={removeBackCover} className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive/90 text-[9px] text-destructive-foreground opacity-0 group-hover:opacity-100 transition">✕</button>
                </div>
              )}
              {extraImages.map((img) => {
                const src = img.url ?? img.filePath ?? "";
                if (!src) return null;
                return (
                  <div key={img.id} className="relative group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="h-14 w-auto object-cover rounded border border-border cursor-zoom-in hover:opacity-90 transition" style={{ maxWidth: 44 }} onClick={() => setLightboxUrl(src)} />
                    <button onClick={() => setDeleteImageId(img.id)} className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive/90 text-[9px] text-destructive-foreground opacity-0 group-hover:opacity-100 transition">✕</button>
                  </div>
                );
              })}
              <label className="h-14 w-9 rounded border border-dashed border-border/50 flex items-center justify-center text-xl text-muted-foreground/40 hover:border-primary/50 hover:text-primary/50 transition cursor-pointer leading-none">
                +
                <input ref={extraFileRef} type="file" accept="image/*" className="hidden" onChange={handleExtraImageUpload} />
              </label>
            </div>
          </div>

          {/* Title / Year / Metadata */}
          <div className="flex-1 p-5 space-y-3 min-w-0">
            <div className="space-y-1">
              <div className="flex items-start justify-between gap-2">
                <p className="flex flex-wrap items-center gap-2 text-lg font-semibold leading-tight">{item.title}{item.collectionStatus === "SOLD" && <SoldChip />}{item.collectionStatus === "WISHLIST" && <WishChip />}</p>
                {item.externalSource && (
                  <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                    <span className="rounded-full border border-status-ok/40 bg-status-ok/10 px-2 py-0.5 text-[10px] font-medium text-status-ok-text">
                      {item.externalSource}
                    </span>
                    {item.externalId && (
                      <button
                        onClick={handleRefetch}
                        disabled={refetching}
                        title={t.item.refetch}
                        className="flex items-center justify-center h-5 w-5 rounded text-muted-foreground hover:text-primary-text-strong transition disabled:opacity-50"
                      >
                        {refetching
                          ? <span className="h-3 w-3 animate-spin rounded-full border border-primary border-t-transparent inline-block" />
                          : <span className="text-xs leading-none">↻</span>
                        }
                      </button>
                    )}
                  </div>
                )}
              </div>
              {item.year && <p className="text-sm text-muted-foreground">{item.year}</p>}
            </div>
            {item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {item.tags.map((t) => (
                  <span key={t.tagValueId} className="rounded-full bg-muted border border-border text-muted-foreground px-2 py-0.5 text-[10px]">
                    {t.tagValue.value || "…"}
                  </span>
                ))}
              </div>
            )}
            {item.metadata && item.externalSource && (
              <>
                <div className="border-t border-border" />
                <MetaDataContent source={item.externalSource} metadata={item.metadata} t={t} onImageClick={setLightboxUrl} />
              </>
            )}
          </div>
        </div>

        {/* Description — full width at bottom of main card */}
        {(() => {
          const desc = typeof item.metadata?.overview === "string" ? item.metadata.overview
            : typeof item.metadata?.description === "string" ? item.metadata.description
            : null;
          if (!desc) return null;
          return (
            <div className="border-t border-border px-5 py-4">
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          );
        })()}
      </div>

      {/* Tabs (artifact section G, variant G1): at most three cards per tab,
          split in lib/tabs/pageTabs.ts. The head card above stays on every tab.
          Only the open tab is mounted; an unsaved form on another tab (the
          grading editor, say) is dropped on switching, as in AssetMan. */}
      <TabBar
        label={item.title}
        tabs={[
          { id: "uebersicht", label: t.item.tabOverview },
          { id: "wert", label: t.item.tabValue },
          { id: "inhalt", label: t.item.tabContent },
          { id: "verwalten", label: t.item.tabManage },
        ]}
        active={tab}
        onSelect={setTab}
      />

      {tab === "uebersicht" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CardPanel title={t.item.general}>
              <dl className="space-y-3">
                {(category.mediaType === "VIDEO" || category.mediaType === "FILM" || category.mediaType === "SERIE") && (
                  <InlineEditableField label={t.item.mediaType} value={item.videoFormat ?? ""} type="select"
                    options={["VHS", "DVD", "Blu-ray", "Ultra HD 4K", "LaserDisc", "HD DVD"].map((f) => ({ value: f, label: f }))}
                    onSave={(v) => saveField("videoFormat", v)}
                  />
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InlineEditableField label={t.item.condition} value={item.condition ?? ""} type="select" options={CONDITIONS} onSave={(v) => saveField("condition", v)} />
                  <InlineEditableField label={t.item.status} value={item.itemStatus ?? ""} type="select" options={ITEM_STATUSES} onSave={(v) => saveField("itemStatus", v)} />
                </div>
                <InlineEditableField label={t.item.barcode} value={item.barcode} onSave={(v) => saveField("barcode", v)} />
                <InlineEditableField label={t.item.location} value={item.location ?? ""} type="select" options={lagerortGroup?.values.map((v) => ({ value: v.value, label: v.value })) ?? []} onSave={(v) => saveField("location", v)} />
              </dl>
            </CardPanel>

            <CardPanel title={t.item.purchase}>
              <dl className="space-y-3">
                <InlineEditableField label={t.item.purchasePrice} value={item.purchasePrice != null ? item.purchasePrice.toString().replace(".", ",") : ""} type="text" placeholder="0,00" suffix="€" onSave={(v) => saveField("purchasePrice", v ? v.replace(",", ".") : null)} />
                <InlineDateField label={t.item.purchaseDate} value={toDateInput(item.purchaseDate)} onSave={(v) => saveField("purchaseDate", v)} />
                <InlineEditableField label={t.item.purchasedAt} value={item.store ?? ""} type="select" options={shopsGroup?.values.map((v) => ({ value: v.value, label: v.value })) ?? []} onSave={(v) => saveField("store", v)} />
              </dl>
            </CardPanel>
          </div>

          {category.fields.length > 0 && (
            <CardPanel title={<><CategoryIcon icon={category.icon} className="h-4 w-4" />{category.name}</>}>
              <dl className="space-y-3">
                {category.fields.map((f) => {
                  const cf = item.customFields.find((c) => c.field.id === f.id);
                  const val = cf?.value ?? "";
                  if (f.fieldType === "SELECT") return <InlineEditableField key={f.id} label={f.name} value={val} type="select" options={f.options.map((o) => ({ value: o, label: o }))} onSave={(v) => saveCustomField(f.id, v)} />;
                  if (f.fieldType === "TEXTAREA") return <InlineEditableField key={f.id} label={f.name} value={val} type="textarea" onSave={(v) => saveCustomField(f.id, v)} />;
                  if (f.fieldType === "NUMBER") return <InlineEditableField key={f.id} label={f.name} value={val} type="number" onSave={(v) => saveCustomField(f.id, v)} />;
                  if (f.fieldType === "DATE") return <InlineDateField key={f.id} label={f.name} value={val} onSave={(v) => saveCustomField(f.id, v)} />;
                  return <InlineEditableField key={f.id} label={f.name} value={val} onSave={(v) => saveCustomField(f.id, v)} />;
                })}
              </dl>
            </CardPanel>
          )}
        </div>
      )}

      {tab === "wert" && (
        <div className="space-y-4">
          {/* Wishlist (1.20), variant B "card with Gekauft". A wish is not stock: it counts in no total. */}
          {item.collectionStatus === "WISHLIST" && (
            <CardPanel title={t.item.wishTitle} bodyClassName="space-y-3">
              {!buyOpen ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-foreground">{t.item.wishNotOwned}</span>
                  <button
                    type="button"
                    onClick={() => { setBuyForm({ price: item.purchasePrice === null ? "" : String(item.purchasePrice).replace(".", ","), date: new Date().toISOString().slice(0, 10) }); setBuyError(""); setBuyOpen(true); }}
                    className="retro-btn shrink-0 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition hover:opacity-90"
                  >
                    {t.item.wishBought}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="buy-price" className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.wishPriceLabel}</label>
                      <input id="buy-price" inputMode="decimal" value={buyForm.price} onChange={(e) => setBuyForm((f) => ({ ...f, price: e.target.value }))} className="retro-field w-full text-xs" placeholder="0,00" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="buy-date" className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.wishDateLabel}</label>
                      <input id="buy-date" type="date" value={buyForm.date} onChange={(e) => setBuyForm((f) => ({ ...f, date: e.target.value }))} className="retro-field w-full text-xs" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={saveBought} disabled={buyBusy} className="retro-btn rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50 transition hover:opacity-90">
                      {buyBusy ? t.common.saving : t.common.save}
                    </button>
                    <button type="button" onClick={() => setBuyOpen(false)} className="text-xs text-muted-foreground hover:text-foreground transition">{t.common.cancel}</button>
                  </div>
                </div>
              )}
              {buyError && <p role="alert" className="text-xs text-destructive-text">{buyError}</p>}
            </CardPanel>
          )}

          {/* Right after buying: say so, and offer to take it back. Gone with the next visit of the page. */}
          {item.collectionStatus === "OWNED" && justBought && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-ok/40 bg-status-ok/10 px-4 py-3 text-sm text-status-ok-text" role="status">
              <span>{t.item.wishNowOwned}</span>
              <button type="button" onClick={undoBought} disabled={buyBusy} className="text-xs underline underline-offset-2 transition hover:opacity-80 disabled:opacity-50">{t.item.wishUndo}</button>
            </div>
          )}
          {buyError && !wishAsk && item.collectionStatus === "OWNED" && <p role="alert" className="text-xs text-destructive-text">{buyError}</p>}

          {/* Sale (1.19), variant A "card with a button" (chosen 02.12.2026). A wishlist entry cannot be sold. */}
          {item.collectionStatus !== "WISHLIST" && (
            <CardPanel title={t.item.saleTitle} bodyClassName="space-y-3">

              {item.collectionStatus === "SOLD" ? (
                <>
                  {(() => {
                    const bought = item.purchasePrice === null ? null : Number(item.purchasePrice);
                    const sold = item.soldPrice === null ? null : Number(item.soldPrice);
                    const profit = profitOf(bought, sold);
                    return (
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between gap-2">
                          <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.saleBoughtFor}</dt>
                          <dd className="font-medium text-foreground">{formatPrice(bought)}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.saleSoldFor}</dt>
                          <dd className="font-medium text-foreground">{sold === null ? <span className="text-muted-foreground">{t.item.saleNoPrice}</span> : formatPrice(sold)}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.saleSoldOn}</dt>
                          <dd className="text-muted-foreground">{formatDate(item.soldDate, locale)}</dd>
                        </div>
                        {profit !== null && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.saleProfit}</dt>
                            <dd className={`font-semibold ${profit >= 0 ? "text-status-ok-text" : "text-destructive-text"}`}>
                              {profit >= 0 ? "+" : ""}{formatPrice(profit)}
                            </dd>
                          </div>
                        )}
                      </dl>
                    );
                  })()}
                  {!saleUndoAsk ? (
                    <button type="button" onClick={() => setSaleUndoAsk(true)} className="retro-btn rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition">
                      {t.item.saleUndo}
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
                      <p className="text-xs text-foreground">{t.item.saleUndoAsk}</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={undoSale} disabled={saleBusy} className="retro-btn rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50 transition hover:opacity-90">{t.item.saleUndoYes}</button>
                        <button type="button" onClick={() => setSaleUndoAsk(false)} className="text-xs text-muted-foreground hover:text-foreground transition">{t.common.cancel}</button>
                      </div>
                    </div>
                  )}
                </>
              ) : !saleOpen ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-foreground">{t.item.saleStillOwned}</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={wishAsk}
                        onClick={() => { setBuyError(""); setWishAsk(true); }}
                        className="retro-btn rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition disabled:opacity-50"
                      >
                        {t.item.wishBack}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSaleForm({ price: "", date: new Date().toISOString().slice(0, 10) }); setSaleError(""); setSaleOpen(true); }}
                        className="retro-btn rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition"
                      >
                        {t.item.saleMark}
                      </button>
                    </div>
                  </div>
                  {wishAsk && (
                    <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
                      <p className="text-xs text-foreground">{t.item.wishBackAsk.replace("{title}", item.title)}</p>
                      <p className="text-xs text-muted-foreground">{t.item.wishBackKeeps}</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={setBackToWish} disabled={buyBusy} className="retro-btn rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50 transition hover:opacity-90">{t.item.wishBackYes}</button>
                        <button type="button" onClick={() => setWishAsk(false)} className="text-xs text-muted-foreground hover:text-foreground transition">{t.common.cancel}</button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">{t.item.saleBoughtFor}: {formatPrice(item.purchasePrice === null ? null : Number(item.purchasePrice))}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="sale-price" className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.salePriceLabel}</label>
                      <input id="sale-price" inputMode="decimal" value={saleForm.price} onChange={(e) => setSaleForm((f) => ({ ...f, price: e.target.value }))} className="retro-field w-full text-xs" placeholder="0,00" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="sale-date" className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.saleDateLabel}</label>
                      <input id="sale-date" type="date" value={saleForm.date} onChange={(e) => setSaleForm((f) => ({ ...f, date: e.target.value }))} className="retro-field w-full text-xs" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={saveSale} disabled={saleBusy} className="retro-btn rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50 transition hover:opacity-90">
                      {saleBusy ? t.common.saving : t.common.save}
                    </button>
                    <button type="button" onClick={() => setSaleOpen(false)} className="text-xs text-muted-foreground hover:text-foreground transition">{t.common.cancel}</button>
                  </div>
                </div>
              )}
              {saleError && <p role="alert" className="text-xs text-destructive-text">{saleError}</p>}
              {wishAsk && buyError && <p role="alert" className="text-xs text-destructive-text">{buyError}</p>}
            </CardPanel>
          )}

          {/* Grading */}
          {item.collection.gradingEnabled && (
          <CardPanel
            title={t.item.grading}
            bodyClassName="space-y-3"
            actions={
              !gradingEdit && (
                <button onClick={openGradingEdit} className="text-[10px] text-foreground underline-offset-2 hover:underline">
                  {item.grading ? t.common.edit : t.collection.add}
                </button>
              )
            }
          >
            {!gradingEdit && !item.grading && (
              <p className="text-xs text-muted-foreground/60">{t.item.gradingNone}</p>
            )}

            {!gradingEdit && item.grading && (
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-3.5">
                {/* Variant A "photo beside the grade" (chosen 02.12.2026): the portrait case gets its own column. */}
                <div>
                  {item.grading.caseImagePath ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.grading.caseImagePath}
                        alt={t.item.gradingPhotoAlt}
                        className="h-32 w-24 cursor-zoom-in rounded-lg border border-border bg-muted object-contain p-1 transition hover:opacity-90"
                        onClick={() => setLightboxUrl(item.grading?.caseImagePath ?? null)}
                      />
                      <div className="mt-1.5 flex justify-center gap-2">
                        <button type="button" onClick={() => casePhotoRef.current?.click()} disabled={casePhotoBusy} className="text-[10px] text-muted-foreground hover:text-primary-text-strong transition disabled:opacity-50">
                          {casePhotoBusy ? t.item.gradingPhotoUploading : t.item.gradingPhotoChange}
                        </button>
                        <button type="button" onClick={() => setConfirmCasePhotoDel(true)} className="text-[10px] text-muted-foreground hover:text-destructive-text transition">
                          {t.common.remove}
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => casePhotoRef.current?.click()}
                      disabled={casePhotoBusy}
                      className="grid h-32 w-24 place-items-center gap-0.5 rounded-lg border border-dashed border-border p-1 text-center text-[11px] text-muted-foreground transition hover:border-primary hover:text-primary-text-strong disabled:opacity-50"
                    >
                      <span aria-hidden className="text-xl leading-none text-accent">+</span>
                      {casePhotoBusy ? t.item.gradingPhotoUploading : t.item.gradingPhotoAdd}
                    </button>
                  )}
                  <input
                    ref={casePhotoRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    aria-label={t.item.gradingPhotoAdd}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadCasePhoto(f);
                      e.target.value = "";
                    }}
                  />
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.gradingService}</dt>
                    <dd className="font-medium text-foreground">{item.grading.service}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.gradingScore}</dt>
                    <dd className="font-medium text-primary-text-strong neon-glow">{item.grading.score}</dd>
                  </div>
                  {item.grading.gradedAt && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.gradingDate}</dt>
                      <dd className="text-muted-foreground">{formatDate(item.grading.gradedAt, locale)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
            {!gradingEdit && item.grading && !item.grading.caseImagePath && !casePhotoError && (
              <p className="text-[10.5px] text-muted-foreground/70">{t.item.gradingPhotoHint}</p>
            )}
            {casePhotoError && <p role="alert" className="text-xs text-destructive-text">{casePhotoError}</p>}

            {gradingEdit && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.gradingService}</label>
                    <input
                      type="text"
                      value={gradingForm.service}
                      onChange={(e) => setGradingForm((f) => ({ ...f, service: e.target.value }))}
                      className="retro-field w-full text-xs"
                      placeholder="VGA, WATA, CGC…"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.gradingScore}</label>
                    <input
                      type="text"
                      value={gradingForm.score}
                      onChange={(e) => setGradingForm((f) => ({ ...f, score: e.target.value }))}
                      className="retro-field w-full text-xs"
                      placeholder="85+, 9.0 A+…"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.gradingDateOptional}</label>
                  <input
                    type="date"
                    value={gradingForm.gradedAt}
                    onChange={(e) => setGradingForm((f) => ({ ...f, gradedAt: e.target.value }))}
                    className="retro-field w-full text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={saveGrading}
                    disabled={gradingSaving || !gradingForm.service.trim() || !gradingForm.score.trim()}
                    className="retro-btn rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50 transition hover:opacity-90"
                  >
                    {gradingSaving ? t.common.saving : t.common.save}
                  </button>
                  <button onClick={() => setGradingEdit(false)} className="text-xs text-muted-foreground hover:text-foreground transition">{t.common.cancel}</button>
                  {item.grading && (
                    <button onClick={() => setConfirmGradingDel(true)} className="ml-auto text-xs text-destructive-text hover:underline">{t.common.remove}</button>
                  )}
                </div>
              </div>
            )}
          </CardPanel>
          )}
        </div>
      )}

      {tab === "inhalt" && (
        <div className="space-y-4">
          {/* Tracklist */}
          {Array.isArray(item.metadata?.tracklist) && (item.metadata.tracklist as TrackEntry[]).length > 0 && (
            <CardPanel title={t.item.tracklist}>
              <ol className="pl-8">
                {(item.metadata.tracklist as TrackEntry[]).map((t, i) => (
                  <li key={i} className="group relative flex items-center gap-2 text-xs py-1">
                    <span className="absolute -left-8 w-6 text-right font-mono text-[10px] text-muted-foreground shrink-0 select-none">{t.pos || String(i + 1)}</span>
                    <span className="flex-1 text-foreground truncate transition-colors duration-150 group-hover:text-primary-text-strong">{t.title}</span>
                    {t.dur && <span className="font-mono text-[10px] text-muted-foreground shrink-0 transition-colors duration-150 group-hover:text-primary-text-strong">{t.dur}</span>}
                  </li>
                ))}
              </ol>
            </CardPanel>
          )}

          <CardPanel title={t.item.notes} bodyClassName="space-y-2">
            <InlineEditableField label="" value={item.notes} type="textarea" placeholder={t.item.notesPlaceholder} onSave={(v) => saveField("notes", v)} />
          </CardPanel>

          {extraGroups.length > 0 && (
            <CardPanel title={t.item.moreDetails}>
              <dl className="space-y-4">
                {extraGroups.map((group) => (
                  <TagGroupDropdown key={group.id} group={group} selectedValueId={item.tags.find((tg) => tg.groupId === group.id)?.tagValueId} onSelect={setGroupTag} noValuesLabel={t.item.noValuesDefined} />
                ))}
              </dl>
            </CardPanel>
          )}
        </div>
      )}

      {tab === "verwalten" && (
        <div className="space-y-4">
          {/* Cover management */}
          <CardPanel title={t.item.cover} clip={false}>
            <div className="flex gap-3 items-start">
              <div ref={pickerRef} className="relative shrink-0">
                <button type="button" onClick={searchCovers} title={t.item.clickToSearchCover}
                  className="group relative w-16 h-20 rounded border border-border bg-muted flex items-center justify-center overflow-hidden hover:border-primary transition"
                >
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <CategoryIcon icon={category.icon} className="h-8 w-8 opacity-20" />
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </button>

                {showCoverPicker && (
                  <div className="absolute left-0 top-[88px] z-30 w-72 rounded-lg border border-border bg-card shadow-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.item.coverSuggestions}</p>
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
                        <p className="text-xs text-muted-foreground">{t.item.noCovers}</p>
                        <button type="button" onClick={searchCovers} className="mt-1 text-[10px] text-primary-text-strong hover:underline">{t.item.searchAgain}</button>
                      </div>
                    )}
                    {!coverLoading && coverResults.length > 0 && (
                      <>
                        <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto">
                          <RegionGroups items={coverResults} renderItem={(r, i, showRegion) => (
                            <button key={i} type="button" title={showRegion && regionMark(r.region) ? `${r.label} · ${regionMark(r.region)}` : r.label} onClick={() => { saveCoverUrl(r.url); setShowCoverPicker(false); }}
                              className="group relative aspect-[3/4] rounded overflow-hidden border border-border hover:border-primary transition"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={r.url} alt={r.label} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }} />
                              <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition" />
                            </button>
                          )} />
                        </div>
                        <p className="text-[9px] text-muted-foreground text-right">{t.item.source}: {[...new Set(coverResults.map((r) => r.source))].join(", ")}</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <input type="url" value={imageUrlDraft} onChange={(e) => setImageUrlDraft(e.target.value)} onBlur={() => { if ((imageUrlDraft || null) !== (imageUrl || null)) saveCoverUrl(imageUrlDraft || null); }} className="retro-field w-full" placeholder={t.item.coverUrlPlaceholder} />
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="rounded border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition disabled:opacity-50">
                    {uploading ? t.item.uploading : t.item.uploadFile}
                  </button>
                  <button type="button" onClick={searchCovers} className="rounded border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition">
                    {t.forms.searchBtn}
                  </button>
                  {imageUrl && <button type="button" onClick={() => saveCoverUrl(null)} className="text-xs text-destructive-text hover:underline">{t.common.remove}</button>}
                  {!imageUrl && item.externalSource && item.externalId && (
                    <button type="button" onClick={handleRefetch} disabled={refetching}
                      className="rounded border border-primary/40 px-3 py-1.5 text-xs text-primary-text-strong hover:bg-primary/10 transition disabled:opacity-50">
                      {refetching ? "…" : t.item.restoreCover}
                    </button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              </div>
            </div>
          </CardPanel>

          <div className="rounded-xl border border-destructive/20 bg-card p-5 space-y-3">
            <h3 className="font-heading text-[10px] text-destructive-text uppercase tracking-widest">{t.common.dangerZone}</h3>
            <p className="text-xs text-muted-foreground">{t.item.deleteTitle}</p>
            <button onClick={() => setConfirmDel(true)} className="rounded-md border border-destructive/40 px-3 py-1.5 text-xs text-destructive-text hover:bg-destructive/10 transition">
              {t.item.deleteButton}
            </button>
          </div>
        </div>
      )}

      <div className="text-xs text-muted-foreground/60 flex gap-4">
        <span>{t.item.created}: {formatDate(item.createdAt, locale)}</span>
        <span>{t.item.updated}: {formatDate(item.updatedAt, locale)}</span>
      </div>

      <DangerZone
        open={confirmDel}
        subject={item.title}
        description={t.danger.item}
        impact={itemImpact}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(false)}
      />

      <DangerZone
        open={deleteImageId !== null}
        subject={t.item.extraImageSubject}
        description={t.danger.image}
        confirmLabel={t.danger.deleteImage}
        onConfirm={removeExtraImage}
        onCancel={() => setDeleteImageId(null)}
      />

      <DangerZone
        open={confirmCasePhotoDel}
        subject={t.item.gradingPhotoAdd}
        description={t.danger.casePhoto}
        confirmLabel={t.danger.deleteCasePhoto}
        onConfirm={removeCasePhoto}
        onCancel={() => setConfirmCasePhotoDel(false)}
      />

      <DangerZone
        open={confirmGradingDel}
        subject={t.item.grading}
        description={t.danger.grading}
        confirmLabel={t.danger.deleteGrading}
        onConfirm={deleteGrading}
        onCancel={() => setConfirmGradingDel(false)}
      />

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt=""
            className="max-w-full max-h-full object-contain rounded shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="absolute top-4 right-4 text-white/60 hover:text-white text-2xl leading-none transition"
            onClick={() => setLightboxUrl(null)}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
