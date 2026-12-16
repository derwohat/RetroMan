"use client";

import { useState, useEffect, useRef } from "react";
import { fetchLiveVersion } from "@/lib/version/liveVersion";

const BUILD_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

export function useVersionCheck(): {
  updateAvailable: boolean;
  latestVersion: string;
  dismiss: () => void;
} {
  const [latestVersion, setLatestVersion] = useState(BUILD_VERSION);
  const [dismissed, setDismissed] = useState(false);
  const inFlight = useRef(false);

  // One request at a time. fetchLiveVersion gives up after 10 seconds, so a
  // request that hangs during a redeploy opens the guard again instead of
  // silencing every later check for the life of the tab.
  async function check() {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const live = await fetchLiveVersion();
      if (live === null) return;
      setLatestVersion(live);
      // Reset dismiss on every check so a persistent mismatch reappears
      if (live !== BUILD_VERSION) setDismissed(false);
    } finally {
      inFlight.current = false;
    }
  }

  useEffect(() => {
    check();
    const interval = setInterval(check, CHECK_INTERVAL_MS);
    const onFocus = () => check();
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return {
    updateAvailable: !dismissed && latestVersion !== BUILD_VERSION,
    latestVersion,
    dismiss: () => setDismissed(true),
  };
}
