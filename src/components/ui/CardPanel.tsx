"use client";

import { useId, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "@/components/LanguageProvider";

/**
 * A card with a heading band (Codebook product-standards.md "Karten-Überschrift:
 * das Kopfband", Fassung "Hauch", 17.12.2026; chosen for RetroMan as variant A
 * on 18.12.2026). The band is the brand tint at 45 % on the card with a 1 px
 * brand line at 35 % underneath (bg-clip-padding keeps the tint from running
 * under the line). The title keeps RetroMan's pixel font, a deliberate deviation
 * from the standard's Geist 15 px / 600 (variant A1 "Pixel-Titel im Markenband",
 * 16.12.2026), but sits on the standard's 20 px line.
 *
 * Height (Codebook "Karten-Überschrift: das Kopfband", Harmonisierung
 * 21.12.2026): a card that carries an action or can carry the Save chip has a
 * 46 px band, any other 37 px. The chip counts while it is not there, so the
 * card does not jump when it appears. Chip and button in the band are 28 px
 * and sit with about 9 px of air, not with a negative margin.
 *
 * One component on purpose: where every card writes its own band, the measures
 * drift apart again. Explanatory text belongs in the body, never in the band.
 *
 * A card that saves itself passes `save` (Codebook "Karte mit Kopfband: Speichern
 * erscheint bei Änderung", variant 3C "Amber"): while something is unsaved the
 * band is tinted in the warning tone and a "Save" chip stands behind the title;
 * after saving the chip reads "Saved" and the title turns green once. With
 * `save` the card is the <form>, so the chip is a real submit and the browser
 * checks required/min/max first.
 *
 * A card that folds passes `collapse`: the title becomes the button that opens
 * and closes it (aria-expanded) with a chevron in front. The body stays in the
 * DOM while shut (`hidden`), so a form keeps what was typed into it. A shut card
 * is only its band, so the line under the band is left out.
 */
export const CARD_PANEL_CLASS = "rounded-xl border border-border bg-card";
// The heights are px, NOT rem: the font-size setting sets the root size (13/15/17
// px), so py-2 / leading-5 / h-7 came out as 7.5 / 18.75 / 26.25 px and the band
// was 34.75 px instead of 37 (measured 18.12.2026). Same reason as .retro-btn in
// globals.css. The title's font size still follows the setting; its LINE does not.
export const CARD_BAND_LAYOUT_CLASS =
  "flex flex-wrap items-center justify-between gap-3 bg-clip-padding px-5 py-[8px] transition-colors duration-300 motion-reduce:transition-none";
/** 46 px with an action or the Save chip, 37 px without (px, not rem: see above). */
export const CARD_BAND_TALL_CLASS = "min-h-[46px]";
export const CARD_BAND_SHORT_CLASS = "min-h-[37px]";
/** Calm band: the brand "Hauch". */
export const CARD_BAND_TINT_CLASS = "border-brand-edge/35 bg-brand-soft/45";
/** Band while the card holds unsaved changes: the app's warning tone. */
export const CARD_BAND_DIRTY_CLASS = "border-status-warn/55 bg-warn-soft";
export const CARD_BAND_CLASS = `${CARD_BAND_LAYOUT_CLASS} ${CARD_BAND_TINT_CLASS}`;
export const CARD_TITLE_CLASS =
  "flex min-w-0 items-center gap-1.5 font-heading text-xs leading-[20px] uppercase tracking-[0.08em] text-foreground";
export const CARD_BODY_CLASS = "px-5 pb-5 pt-4";
/**
 * A button in a band: 28 px like the Save chip (the band has 9 px of air above
 * and below), same type (12 px, 600), same rounding and padding. Only the fill
 * differs: the primary button is filled, the other one outlined. `band-btn`
 * keeps the 28 px on touch screens (a 44 px tap area stands behind it).
 */
export const BAND_BUTTON_CLASS =
  "band-btn relative inline-flex h-[28px] items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-sans text-xs font-semibold uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";
export const BAND_BUTTON_PRIMARY_CLASS = `${BAND_BUTTON_CLASS} bg-primary text-primary-foreground hover:opacity-90`;
export const BAND_BUTTON_OUTLINE_CLASS = `${BAND_BUTTON_CLASS} border border-border bg-card text-foreground hover:border-primary-text`;
export const SAVE_CHIP_CLASS =
  "save-chip relative inline-flex h-[28px] items-center gap-1.5 whitespace-nowrap rounded-md border bg-card pl-2 pr-2.5 font-sans text-xs font-semibold uppercase tracking-[0.05em]";

type HeadingLevel = 2 | 3;

export interface CardSave {
  /** The form differs from the saved state (see useDirty). */
  dirty: boolean;
  /** "saved" runs for the acknowledgement; see useSaveState in SaveButton.tsx. */
  state: "idle" | "saving" | "saved";
  /**
   * The chip's word where the card is an act rather than a form: "Passwort
   * ändern" names what happens (it ends every session), "Save" would not.
   * Defaults to the usual "Save".
   */
  label?: string;
}

export interface CardPanelProps {
  title: ReactNode;
  /** Shown right after the title, e.g. a count or a status chip. */
  status?: ReactNode;
  /** The card's own action, at the right end of the band. */
  actions?: ReactNode;
  /** Heading level of the title; 2 by default, 3 where the page already uses h2 for sections. */
  level?: HeadingLevel;
  as?: "div" | "section";
  /** With `save` the whole card is the <form>; this is its submit handler. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /** Turns on "Save appears on change" for a card that saves itself. */
  save?: CardSave;
  /** The card folds: whether it is open and what a click on the title does. */
  collapse?: { open: boolean; onToggle: () => void };
  /** No padding in the body, for a list that runs across the full card width. */
  flush?: boolean;
  /** Extra classes for the outer card (grid placement, width). */
  className?: string;
  /** Spacing of the body's children; "space-y-4" by default. */
  bodyClassName?: string;
  /**
   * Clip the content to the rounded corners (default). Off for a card whose
   * body opens a popover that must reach past the card edge; the band then
   * rounds its own top corners instead.
   */
  clip?: boolean;
  "data-testid"?: string;
  children: ReactNode;
}

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "h-4 w-4 shrink-0",
} as const;

/** Lucide "save". */
function SaveIcon(): ReactNode {
  return (
    <svg {...ICON_PROPS} strokeWidth={2}>
      <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />
      <path d="M7 3v4a1 1 0 0 0 1 1h7" />
    </svg>
  );
}

/** Lucide "check". */
function CheckIcon(): ReactNode {
  return (
    <svg {...ICON_PROPS} strokeWidth={2.4}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }): ReactNode {
  return (
    <svg {...ICON_PROPS} strokeWidth={2.4} className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? "rotate-90" : ""}`}>
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

function SaveChip({ save }: { save: CardSave }): ReactNode {
  const { t } = useTranslations();
  // Typing during the acknowledgement brings "Save" back at once.
  if (save.dirty) {
    return (
      <button
        type="submit"
        disabled={save.state === "saving"}
        className={`${SAVE_CHIP_CLASS} border-primary-text text-primary-text-strong hover:bg-update-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60`}
      >
        <SaveIcon />
        {save.label ?? t.common.save}
      </button>
    );
  }
  if (save.state === "saved") {
    return (
      <button
        type="submit"
        disabled
        className={`${SAVE_CHIP_CLASS} min-w-[118px] justify-center border-status-ok-text text-status-ok-text`}
      >
        <CheckIcon />
        {t.common.saved}
      </button>
    );
  }
  return null;
}

export function CardPanel({
  title,
  status,
  actions,
  level = 2,
  as = "div",
  onSubmit,
  save,
  collapse,
  flush = false,
  className,
  bodyClassName = "space-y-4",
  clip = true,
  "data-testid": testId,
  children,
}: CardPanelProps): ReactNode {
  const { t } = useTranslations();
  const titleId = useId();
  const bodyId = useId();
  const Heading = level === 2 ? "h2" : "h3";
  const acknowledged = save?.state === "saved" && !save.dirty;
  // Inner radius = the card's 12 px minus its 1 px border.
  const outerClass = [CARD_PANEL_CLASS, clip ? "overflow-hidden" : "", className ?? ""].filter(Boolean).join(" ");
  const folded = collapse ? !collapse.open : false;
  const bandClass = [
    CARD_BAND_LAYOUT_CLASS,
    folded ? "" : "border-b",
    save || actions ? CARD_BAND_TALL_CLASS : CARD_BAND_SHORT_CLASS,
    save?.dirty ? CARD_BAND_DIRTY_CLASS : CARD_BAND_TINT_CLASS,
    clip ? "" : "rounded-t-[11px]",
  ].filter(Boolean).join(" ");
  const titleClass = acknowledged ? `${CARD_TITLE_CLASS} quittung-titel` : CARD_TITLE_CLASS;
  // A screen reader hears no tint: the words carry the state.
  const liveMessage = save?.dirty ? t.common.unsavedTitle : acknowledged ? t.common.saved : "";

  const content = (
    <>
      <div className={bandClass} data-card-band="">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Heading id={titleId} className={titleClass}>
            {collapse ? (
              <button
                type="button"
                onClick={collapse.onToggle}
                aria-expanded={collapse.open}
                aria-controls={bodyId}
                className="inline-flex items-center gap-2 text-left uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <ChevronIcon open={collapse.open} />
                {title}
              </button>
            ) : (
              title
            )}
          </Heading>
          {status}
          {save ? <SaveChip save={save} /> : null}
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      <div id={bodyId} hidden={folded} className={`${flush ? "" : CARD_BODY_CLASS} ${bodyClassName}`}>{children}</div>
      {save ? <span aria-live="polite" className="sr-only">{liveMessage}</span> : null}
    </>
  );

  if (save) {
    return (
      <form aria-labelledby={titleId} data-testid={testId} className={outerClass} onSubmit={onSubmit}>
        {content}
      </form>
    );
  }
  const Outer = as;
  return (
    <Outer aria-labelledby={titleId} data-testid={testId} className={outerClass}>
      {content}
    </Outer>
  );
}
