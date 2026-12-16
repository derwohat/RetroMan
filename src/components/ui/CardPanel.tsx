import { useId, type ReactNode } from "react";

/**
 * A card with a heading band (Codebook product-standards.md "Karten-Überschrift:
 * das Kopfband", Fassung F; chosen for RetroMan as variant A1 "Pixel-Titel im
 * Markenband" on 16.12.2026). The band is the brand at 12 % on the card with a
 * 2 px brand line underneath; the title keeps RetroMan's pixel font but stands in
 * the text colour, so it reads in every theme (the old magenta 10 px title fell
 * to 3.27:1 in Modern dark).
 *
 * One component on purpose: where every card writes its own band, the measures
 * drift apart again. Explanatory text belongs in the body, never in the band.
 */
export const CARD_PANEL_CLASS = "rounded-xl border border-border bg-card";
export const CARD_BAND_CLASS =
  "flex flex-wrap items-center justify-between gap-3 border-b-2 border-brand-edge bg-brand-soft px-5 py-3";
export const CARD_TITLE_CLASS =
  "flex min-w-0 items-center gap-1.5 font-heading text-xs leading-normal uppercase tracking-[0.08em] text-foreground";
export const CARD_BODY_CLASS = "px-5 pb-5 pt-4";

type HeadingLevel = 2 | 3;

export interface CardPanelProps {
  title: ReactNode;
  /** Shown right after the title, e.g. a count or a status chip. */
  status?: ReactNode;
  /** The card's own action, at the right end of the band. */
  actions?: ReactNode;
  /** Heading level of the title; 2 by default, 3 where the page already uses h2 for sections. */
  level?: HeadingLevel;
  as?: "div" | "section";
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

export function CardPanel({
  title,
  status,
  actions,
  level = 2,
  as = "div",
  className,
  bodyClassName = "space-y-4",
  clip = true,
  "data-testid": testId,
  children,
}: CardPanelProps): ReactNode {
  const titleId = useId();
  const Outer = as;
  const Heading = level === 2 ? "h2" : "h3";
  // Inner radius = the card's 12 px minus its 1 px border.
  const outerClass = [CARD_PANEL_CLASS, clip ? "overflow-hidden" : "", className ?? ""].filter(Boolean).join(" ");
  const bandClass = clip ? CARD_BAND_CLASS : `${CARD_BAND_CLASS} rounded-t-[11px]`;

  return (
    <Outer
      aria-labelledby={titleId}
      data-testid={testId}
      className={outerClass}
    >
      <div className={bandClass}>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Heading id={titleId} className={CARD_TITLE_CLASS}>
            {title}
          </Heading>
          {status}
        </div>
        {actions}
      </div>
      <div className={`${CARD_BODY_CLASS} ${bodyClassName}`}>{children}</div>
    </Outer>
  );
}
