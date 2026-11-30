"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/components/LanguageProvider";

const DISMISSED_KEY = "deletionRestoredNoticeDismissed";

/**
 * One notice for a person who signed in again inside the 30-day period and so
 * took their account deletion back. The server only renders it for a session
 * that did that; closing it is remembered for the rest of the browser session
 * so it does not return on every page. A sentence about what happened, not an
 * error: the colour sits on the edge and the symbol, the text stays normal.
 */
export function DeletionRestoredNotice(): React.ReactNode {
  const { t } = useTranslations();
  // Read after mount, not while rendering: the server cannot see the browser's
  // storage, and a different first render than the server's would not hydrate.
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISSED_KEY) === "1") setDismissed(true);
    } catch {
      // Storage can be blocked; the notice then stays until it is closed.
    }
  }, []);
  if (dismissed) return null;

  function dismiss(): void {
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Storage can be blocked; the notice then simply goes away for this page.
    }
    setDismissed(true);
  }

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-3 rounded-r-md border-l-[3px] border-status-ok bg-card px-4 py-3 text-xs text-foreground shadow-lg"
    >
      <span aria-hidden="true" className="text-status-ok">✓</span>
      <p className="flex-1">{t.common.deletionRestored}</p>
      <button type="button" onClick={dismiss} className="text-primary-text hover:underline">
        {t.common.deletionRestoredDismiss}
      </button>
    </div>
  );
}
