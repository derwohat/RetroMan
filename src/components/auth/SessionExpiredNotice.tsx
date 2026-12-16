import type { ReactNode } from "react";

/**
 * "Your session has expired" on the sign-in page (Codebook product-standards.md
 * "Hinweis Sitzung abgelaufen", form B "Streifen mit Uhr", colour M "Markenfarbe";
 * confirmed for RetroMan in the artifact on 16.12.2026). The same card in every
 * Man-Suite app, only the colour is the app's own brand: brand tint as surface,
 * a 4 px brand edge on the left, a fine outline at 30 %.
 *
 * The clock carries the meaning as well, so the notice does not rely on colour
 * alone. role="status", not "alert": nothing went wrong, the session ran out.
 */
export function SessionExpiredNotice({ message }: { message: string }): ReactNode {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border border-brand-edge-soft border-l-4 border-l-brand-edge bg-brand-soft px-3 py-2.5"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 h-4 w-4 shrink-0 text-brand-edge"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      <p className="text-sm leading-snug text-foreground">{message}</p>
    </div>
  );
}
