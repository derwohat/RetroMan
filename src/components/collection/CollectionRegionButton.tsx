"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "@/components/LanguageProvider";
import { REGIONS, isRegion, type Region } from "@/lib/region/region";

type RegionState = { override: Region | null; effective: Region; profile: Region };

/** Reads an answer of the region route; anything unexpected is treated as no answer. */
function parseState(value: unknown): RegionState | null {
  if (typeof value !== "object" || value === null) return null;
  const { override, effective, profile } = value as Record<string, unknown>;
  if (!isRegion(effective) || !isRegion(profile)) return null;
  return { override: isRegion(override) ? override : null, effective, profile };
}

const FOLLOW_PROFILE = "";

/**
 * Toolbar button of a game collection: shows the region searches use here
 * and lets the person change it for this collection. Saved at once, like the
 * other switches of the toolbar.
 */
export function CollectionRegionButton({ collectionId }: { collectionId: string }): ReactNode {
  const { t } = useTranslations();
  const [state, setState] = useState<RegionState | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const endpoint = `/api/collection-settings/${collectionId}/region`;

  useEffect(() => {
    let cancelled = false;
    fetch(endpoint)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: unknown) => { if (!cancelled) setState(parseState(data)); })
      .catch(() => { if (!cancelled) setState(null); });
    return () => { cancelled = true; };
  }, [endpoint]);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  async function choose(value: string) {
    setError("");
    const override = value === FOLLOW_PROFILE ? null : value;
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ override }),
      });
      const next = res.ok ? parseState(await res.json()) : null;
      if (!next) throw new Error("rejected");
      setState(next);
    } catch {
      // The radio keeps showing what is really stored; say why it did not move.
      setError(t.region.saveFailed);
    }
  }

  // No answer yet (or not signed in): show nothing rather than a button that cannot work.
  if (!state) return null;

  const current = state.override ?? FOLLOW_PROFILE;
  const options: Array<{ value: string; label: string; hint: string }> = [
    { value: FOLLOW_PROFILE, label: t.region.followsProfile, hint: `(${state.profile})` },
    ...REGIONS.map((r) => ({ value: r as string, label: r, hint: t.region.zones[r] })),
  ];

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={t.region.popoverTitle}
        className={`h-[32px] flex items-center gap-1.5 rounded-md border px-3 text-xs transition ${open ? "border-primary text-primary-text-strong" : "border-border text-muted-foreground hover:border-primary hover:text-primary-text-strong"}`}
      >
        <span>{t.region.title}</span>
        <span className="font-semibold text-foreground">{state.effective}</span>
        <span aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 w-60 rounded-lg border border-border bg-card shadow-xl p-3 space-y-1">
          <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">{t.region.popoverTitle}</p>
          {options.map((o) => (
            <label key={o.value || "profile"} className="flex cursor-pointer items-center gap-2 py-1">
              <input
                type="radio"
                name={`region-${collectionId}`}
                checked={current === o.value}
                onChange={() => { void choose(o.value); }}
                className="accent-primary"
              />
              <span className="text-xs text-foreground">{o.label}</span>
              <small className="text-[10px] text-muted-foreground">{o.hint}</small>
            </label>
          ))}
          {error && <p role="alert" className="pt-1 text-[11px] text-destructive-text">{error}</p>}
        </div>
      )}
    </div>
  );
}
