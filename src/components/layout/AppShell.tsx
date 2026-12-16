"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { AppHeader } from "./AppHeader";
import { AppSidebar } from "./AppSidebar";
import { ChangelogModal } from "./ChangelogModal";
import { SessionExpiryGuard, expiredLoginTarget } from "@/components/SessionExpiryGuard";
import { createActivitySignal } from "@/lib/auth/activitySignal";

export function AppShell({
  children,
  role,
  idleSeconds,
}: {
  children: React.ReactNode;
  /** Read on the server, so the sidebar is complete in the first paint. */
  role: "USER" | "ADMIN" | null;
  /**
   * The admin's "Abmelden nach Untätigkeit" setting, read on the server (the
   * same clamped value the session cookie lives for). Until 1.22.1 the
   * browser used a fixed 30 minutes, whatever the setting said.
   */
  idleSeconds: number;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [changelogForceOpen, setChangelogForceOpen] = useState(false);
  const pathname = usePathname();

  // Tapping a destination navigates but leaves the drawer covering it, so it
  // closes on every route change.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Escape is what people try when an overlay is in the way, and without it
  // the only way out is hitting the backdrop precisely.
  useEffect(() => {
    if (!sidebarOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSidebarOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  // Security: closes the screen of a person who walked away, so their data
  // does not stay on view. The server ends the session on its own; this only
  // makes the page follow instead of waiting for the next click. Browser
  // input restarts this timer, requests restart the server's window;
  // whichever runs out first, the person lands on the same sign-in page with
  // the notice saying why. The same input tells the server, at most once a
  // minute, that someone is working (lib/auth/activitySignal.ts), so both
  // count the same thing.
  useEffect(() => {
    const signalActivity = createActivitySignal();
    let timer: ReturnType<typeof setTimeout>;
    function endSession() {
      const target = expiredLoginTarget(window.location.pathname + window.location.search);
      signOut({ redirectTo: target }).catch((error: unknown) => {
        // Without a working sign-out the page must still not stay open.
        console.error("[session] sign-out after inactivity failed", error);
        window.location.replace(target);
      });
    }
    function reset() {
      clearTimeout(timer);
      timer = setTimeout(endSession, idleSeconds * 1000);
    }
    function onActivity() {
      reset();
      signalActivity();
    }
    const events = ["mousemove", "keydown", "click", "touchstart", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, onActivity));
    };
  }, [idleSeconds]);

  return (
    <div className="flex h-viewport flex-col bg-background grid-bg">
      <SessionExpiryGuard />
      <AppHeader
        onMenuToggle={() => setSidebarOpen((v) => !v)}
        sidebarOpen={sidebarOpen}
      />
      <div className="flex flex-1 overflow-hidden">
        <AppSidebar
          role={role}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenChangelog={() => setChangelogForceOpen(true)}
        />
        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-6">
          {children}
        </main>
      </div>
      <ChangelogModal
        forceOpen={changelogForceOpen}
        onClose={() => setChangelogForceOpen(false)}
      />
    </div>
  );
}
