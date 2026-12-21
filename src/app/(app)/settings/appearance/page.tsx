"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/components/LanguageProvider";
import { CardPanel } from "@/components/ui/CardPanel";

type ColorTheme = "retro80s" | "retro90s" | "modern";

/**
 * Einstellungen › Darstellung, the fixed entry every Man-Suite app has under
 * this name (Codebook "Einstellungen aufteilen", Harmonisierung 21.12.2026).
 * The card moved here unchanged from the profile page: colour world and
 * light/dark are choices of this browser and apply on click, so there is no
 * chip. Font size and interface language are settings of the whole app and
 * stay under "System".
 */
export default function AppearancePage() {
  const { t } = useTranslations();
  const [colorTheme, setColorTheme] = useState<ColorTheme>("retro80s");
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Only the three known values count; a hand-edited storage entry must not
    // end up as a data-theme the stylesheet does not know.
    const stored = localStorage.getItem("colorTheme");
    if (stored === "retro80s" || stored === "retro90s" || stored === "modern") setColorTheme(stored);
    setIsDark(localStorage.getItem("theme") !== "light");
  }, []);

  function applyColorTheme(theme: ColorTheme): void {
    setColorTheme(theme);
    localStorage.setItem("colorTheme", theme);
    document.documentElement.setAttribute("data-theme", theme);
  }

  function applyDarkMode(dark: boolean): void {
    setIsDark(dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", dark);
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-heading text-xs text-primary-text-strong neon-glow uppercase tracking-widest">
          {t.settings.appearanceTitle}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.settings.appearanceSubtitle}</p>
      </div>

      <CardPanel as="section" title={t.profile.appearance} level={3}>
        <p className="text-xs text-muted-foreground">{t.profile.appearanceHint}</p>
        <div className="grid grid-cols-3 gap-3">
          {([
            { id: "retro80s", label: t.profile.themeRetro80s, hint: t.profile.themeRetro80sHint, swatches: ["#0d0b1e", "#ff2d95", "#00f5d4", "#161429"] },
            { id: "retro90s", label: t.profile.themeRetro90s, hint: t.profile.themeRetro90sHint, swatches: ["#0e0e0e", "#e94560", "#f5a623", "#1a1a1a"] },
            { id: "modern",   label: t.profile.themeModern,   hint: t.profile.themeModernHint,   swatches: ["#0f172a", "#6366f1", "#06b6d4", "#1e293b"] },
          ] as const).map((th) => (
            <button key={th.id} type="button" onClick={() => applyColorTheme(th.id)}
              aria-pressed={colorTheme === th.id}
              className={`rounded-lg border-2 p-3 text-left transition ${colorTheme === th.id ? "border-primary" : "border-border hover:border-primary/50"}`}>
              <div className="flex gap-1 mb-2">
                {th.swatches.map((c, i) => <div key={i} className="h-4 flex-1 rounded" style={{ background: c }} />)}
              </div>
              <p className="text-xs font-medium text-foreground">{th.label}</p>
              <p className="text-[10px] text-muted-foreground">{th.hint}</p>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => applyDarkMode(true)} aria-pressed={isDark}
            className={`rounded-md border px-3 py-1.5 text-xs transition ${isDark ? "border-primary bg-primary/10 text-primary-text" : "border-border text-muted-foreground hover:border-primary/50"}`}>
            {t.profile.darkMode}
          </button>
          <button type="button" onClick={() => applyDarkMode(false)} aria-pressed={!isDark}
            className={`rounded-md border px-3 py-1.5 text-xs transition ${!isDark ? "border-primary bg-primary/10 text-primary-text" : "border-border text-muted-foreground hover:border-primary/50"}`}>
            {t.profile.lightMode}
          </button>
        </div>
      </CardPanel>
    </div>
  );
}
