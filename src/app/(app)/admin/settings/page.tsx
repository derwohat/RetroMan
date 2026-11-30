"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useTranslations } from "@/components/LanguageProvider";
import { MailProbe } from "@/components/admin/MailProbe";
import { SaveButton, useSaveState } from "@/components/ui/SaveButton";
import { errorText } from "@/lib/api/errorText";

const DONATION_URL = "https://paypal.me/RetroManFree";

type FontSize = "small" | "medium" | "large";
type InterfaceLanguage = "de" | "en" | "fr";
/** The settings that apply on click, without a save button. */
type QuickSetting = "interfaceLanguage" | "fontSize" | "requireMfa";

const LANGUAGE_NAMES: Record<InterfaceLanguage, string> = { de: "Deutsch", en: "English", fr: "Français" };

// Colour carries the symbol only; the sentence stays in the normal text colour.
// Long coloured text does not hold 4.5:1 on the theme's muted surface (the error
// red reaches 3.2-4.4:1), while a single symbol only needs 3:1.
const MIGRATION_SYMBOL_COLORS: Record<string, string> = {
  "✓": "text-status-ok",
  "✗": "text-destructive",
  "▶": "text-primary-text",
};

function MigrationLogLine({ line }: { line: string }): ReactNode {
  const symbol = line.charAt(0);
  const symbolColor = MIGRATION_SYMBOL_COLORS[symbol];
  if (!symbolColor) {
    return <p className="font-mono text-[11px] leading-5 text-muted-foreground">{line || " "}</p>;
  }
  return (
    <p className="font-mono text-[11px] leading-5 text-foreground">
      <span className={symbolColor}>{symbol}</span>
      {line.slice(symbol.length)}
    </p>
  );
}

function applyFontSizeClass(size: FontSize): void {
  document.documentElement.classList.remove("font-size-small", "font-size-medium", "font-size-large");
  document.documentElement.classList.add(`font-size-${size}`);
}

type Settings = {
  discogsApiKey: boolean;
  theGamesDbKey: boolean;
  tmdbApiKey: boolean;
  omdbApiKey: boolean;
  comicVineKey: boolean;
  googleBooksKey: boolean;
  requireMfa: boolean;
  fontSize: string;
  interfaceLanguage: string;
  sessionIdleMinutes: number;
  sessionAbsoluteHours: number;
};

const FREE_SOURCES = [
  { label: "Open Library", icon: "📖", categories: ["Bücher", "Manga"], description: "Freie Bücher-Datenbank mit Millionen von Einträgen — inkl. Manga-Bände.", url: "https://openlibrary.org" },
];

const SERVICES = [
  {
    key: "discogsApiKey" as const,
    label: "Discogs",
    categories: ["Musik"],
    icon: "💿",
    description: "Musik-Datenbank für CDs, Vinyl, MCs — Suche und Cover für alle Musiksammlungen.",
    steps: [
      "Registriere dich kostenlos auf discogs.com",
      "Gehe zu discogs.com/settings/developers",
      'Scrolle zu "Personal Access Tokens" (nicht zu Apps/OAuth)',
      '"Neues Token generieren" klicken',
      "Kopiere den generierten Token (langer Zufallsstring)",
    ],
    url: "https://www.discogs.com/settings/developers",
  },
  {
    key: "theGamesDbKey" as const,
    label: "TheGamesDB",
    categories: ["Spiele"],
    icon: "🕹️",
    description: "Spiele-Datenbank — Suche, Cover und Metadaten für alle Spielesammlungen.",
    steps: [
      "Registriere dich auf thegamesdb.net",
      "Navigiere zu deinem Profil → API-Bereich",
      "Kopiere deinen API Key",
    ],
    url: "https://thegamesdb.net",
  },
  {
    key: "tmdbApiKey" as const,
    label: "TMDB",
    categories: ["Filme", "Serien"],
    icon: "🎬",
    description: "Film- und Serien-Datenbank — Suche, Cover und Beschreibungen.",
    steps: [
      "Registriere dich kostenlos auf themoviedb.org",
      'Gehe zu Einstellungen → API → "API-Schlüssel anfragen"',
      'Wähle "Developer" und fülle das Formular aus',
      "Kopiere den API Read Access Token (v4)",
    ],
    url: "https://www.themoviedb.org/settings/api",
  },
  {
    key: "omdbApiKey" as const,
    label: "OMDb",
    categories: ["Filme", "Serien"],
    icon: "⭐",
    description: "Liefert IMDB-Bewertungen für Filme und Serien (1.000 Anfragen/Tag kostenlos). Ergänzt TMDB.",
    steps: [
      "Gehe zu omdbapi.com/apikey.aspx",
      'Wähle "FREE" (1.000 Anfragen täglich)',
      "E-Mail-Adresse eingeben und absenden",
      "Link in der Bestätigungs-E-Mail klicken",
      "API-Key aus der E-Mail kopieren",
    ],
    url: "https://www.omdbapi.com/apikey.aspx",
  },
  {
    key: "comicVineKey" as const,
    label: "ComicVine",
    categories: ["Comics"],
    icon: "🦸",
    description: "Umfangreiche Comic-Datenbank — Suche, Cover und Metadaten (Marvel, DC, Indie u.v.m.).",
    steps: [
      "Registriere dich kostenlos auf comicvine.gamespot.com",
      'Gehe zu comicvine.gamespot.com/api — klicke auf "Get API Key"',
      "Kopiere den API Key",
    ],
    url: "https://comicvine.gamespot.com/api/",
  },
  {
    key: "googleBooksKey" as const,
    label: "Google Books",
    categories: ["Bücher", "Manga", "Comics"],
    icon: "📚",
    optional: true,
    description: "Funktioniert ohne Key (1.000 Anfragen/Tag). Key hinterlegen für höheres Rate Limit.",
    steps: [
      "Gehe zu console.cloud.google.com und melde dich mit deinem Google-Konto an",
      'Erstelle ein neues Projekt oder wähle ein bestehendes',
      'Suche in der API-Bibliothek nach "Books API" und aktiviere sie',
      'Gehe zu "Anmeldedaten" → "Anmeldedaten erstellen" → "API-Schlüssel"',
      "Kopiere den generierten API-Schlüssel",
    ],
    url: "https://console.cloud.google.com/apis/library/books.googleapis.com",
  },
];

type MigrateStatus = { applied: number; failed: number; lastMigration: string | null; lastApplied: string | null; hasFailed: boolean };

export default function AdminSettingsPage() {
  const { t } = useTranslations();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [keys, setKeys] = useState<Record<string, string>>({});
  // Codebook: a setup guide stays open while its service is not configured,
  // so what still needs doing is visible without hunting. Manual clicks are
  // kept per service here and win over that default.
  const [expandOverrides, setExpandOverrides] = useState<Record<string, boolean>>({});
  const [requireMfa, setRequireMfa] = useState(false);
  const [fontSize, setFontSize] = useState<FontSize>("medium");
  const [interfaceLanguage, setInterfaceLanguage] = useState<InterfaceLanguage>("de");
  const [settingError, setSettingError] = useState<{ field: QuickSetting; message: string } | null>(null);
  const [idleMinutes, setIdleMinutes] = useState(60);
  const [absoluteHours, setAbsoluteHours] = useState(12);
  const [limitError, setLimitError] = useState(false);
  const [limitState, setLimitState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  // One hook per component rather than one per row: a hook cannot be
  // called from inside a map, and the rows are a list.
  const keySave = useSaveState();
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [keyError, setKeyError] = useState("");
  // Codebook docs/product-standards.md, "Anleitungen zu Fremddiensten": the
  // open instructions are only half of it — the other half is proof that the
  // key actually works. Kept per service, so testing one does not wipe the
  // answer of another.
  const [probing, setProbing] = useState<string | null>(null);
  const [probeResult, setProbeResult] = useState<
    Record<string, { status: string; httpStatus?: number; message?: string }>
  >({});
  const [migrateStatus, setMigrateStatus] = useState<MigrateStatus | null>(null);
  const [migrating, setMigrating] = useState(false);
  const [migrateOutput, setMigrateOutput] = useState<string[] | null>(null);
  const [migrateSuccess, setMigrateSuccess] = useState<boolean | null>(null);
  const [donationQr, setDonationQr] = useState<string>("");

  useEffect(() => {
    import("qrcode").then((QRCode) => {
      QRCode.toDataURL(DONATION_URL, { width: 120, margin: 1, color: { dark: "#ff2d95", light: "#0d0b1e" } })
        .then(setDonationQr)
        .catch(() => {});
    });
  }, []);

  useEffect(() => {
    fetch("/api/admin/migrate").then((r) => r.ok ? r.json() : null).then((d) => { if (d) setMigrateStatus(d); });
  }, []);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((data: Settings) => {
        setSettings(data);
        setRequireMfa(data.requireMfa);
        setFontSize((data.fontSize as "small" | "medium" | "large") ?? "medium");
        setInterfaceLanguage((data.interfaceLanguage as "de" | "en" | "fr") ?? "de");
        setIdleMinutes(data.sessionIdleMinutes ?? 60);
        setAbsoluteHours(data.sessionAbsoluteHours ?? 12);
      });
  }, []);

  async function saveKey(serviceKey: string) {
    const value = keys[serviceKey];
    if (!value) return;
    setKeyError("");
    setSavingKey(serviceKey);
    try {
      await keySave.run(async () => {
        const res = await fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [serviceKey]: value }),
        });
        if (!res.ok) throw new Error(await errorText(res, t.common.error));
        setSettings((prev) => (prev ? { ...prev, [serviceKey]: true } : prev));
        setKeys((prev) => {
          const next = { ...prev };
          delete next[serviceKey];
          return next;
        });
      });
    } catch (error) {
      setKeyError(error instanceof Error ? error.message : String(error));
    }
    setSavingKey(null);
  }

  async function clearKey(serviceKey: string) {
    setKeyError("");
    setSavingKey(serviceKey);
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [serviceKey]: null }),
    });
    setSavingKey(null);
    if (!res.ok) {
      setKeyError(await errorText(res, t.common.error));
      return;
    }
    setSettings((prev) => (prev ? { ...prev, [serviceKey]: false } : prev));
    // A deleted key makes an old verdict a lie — it would still read "works"
    // next to a field that is now empty.
    setProbeResult((prev) => {
      const next = { ...prev };
      delete next[serviceKey];
      return next;
    });
  }

  /**
   * Asks the service itself whether the stored key works, and shows its
   * answer in its own words. The key never leaves the server — only the
   * verdict about it comes back.
   */
  async function probeKey(serviceKey: string) {
    setProbing(serviceKey);
    setProbeResult((prev) => {
      const next = { ...prev };
      delete next[serviceKey];
      return next;
    });
    try {
      const res = await fetch("/api/admin/settings/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service: serviceKey }),
      });
      if (res.status === 429) {
        const d = await res.json().catch(() => ({}));
        setProbeResult((p) => ({
          ...p,
          [serviceKey]: {
            status: "failed",
            message: t.settings.probeRateLimited.replace("{secs}", String(d.retryAfterSecs ?? 60)),
          },
        }));
        return;
      }
      if (!res.ok) {
        // Read the body BEFORE the state update: the callback handed to
        // setProbeResult is not async, so an await inside it does not compile.
        const text = await errorText(res, t.common.error);
        setProbeResult((p) => ({ ...p, [serviceKey]: { status: "failed", message: text } }));
        return;
      }
      const ergebnis = await res.json();
      setProbeResult((p) => ({ ...p, [serviceKey]: ergebnis }));
    } catch (error) {
      // A browser-side fault is still an answer the admin needs to see.
      setProbeResult((p) => ({
        ...p,
        [serviceKey]: { status: "failed", message: error instanceof Error ? error.message : String(error) },
      }));
    } finally {
      setProbing(null);
    }
  }

  /**
   * Saves one of the quick settings. They take effect on screen at the click,
   * so a refused save has to be undone there and said out loud — up to 1.10.1
   * a failure here went unnoticed and the screen showed a value that was
   * never stored. The reason is the server's own text (errorText).
   */
  async function saveSetting(
    field: QuickSetting,
    value: string | boolean,
    revert: () => void,
    keptLabel: string,
  ): Promise<void> {
    setSettingError(null);
    let reason: string;
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (res.ok) return;
      reason = await errorText(res, t.common.error);
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
    }
    revert();
    setSettingError({
      field,
      message: t.settings.settingNotSaved
        .replace("{reason}", reason.replace(/[.!]+$/, ""))
        .replace("{value}", keptLabel),
    });
  }

  function fontLabel(size: FontSize): string {
    return size === "small" ? t.settings.fontSmall : size === "medium" ? t.settings.fontMedium : t.settings.fontLarge;
  }

  // Codebook pattern "chip with a coloured edge": the colour sits on the edge,
  // the text stays in the foreground tone — --destructive as text misses
  // 4.5:1 on --card in three themes.
  function settingErrorFor(field: QuickSetting): ReactNode {
    if (settingError?.field !== field) return null;
    return (
      <p role="alert" className="mt-2 border-l-2 border-destructive pl-2 text-xs text-foreground">
        {settingError.message}
      </p>
    );
  }

  async function saveSessionLimits(idle: number, absolute: number) {
    setLimitError(false);
    setLimitState("saving");
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionIdleMinutes: idle, sessionAbsoluteHours: absolute }),
    });
    if (!res.ok) {
      // Put the stored values back on screen; leaving the rejected number
      // there would read as saved. The error stripe stays until the next
      // interaction.
      setLimitError(true);
      setLimitState("error");
      setIdleMinutes(settings?.sessionIdleMinutes ?? 60);
      setAbsoluteHours(settings?.sessionAbsoluteHours ?? 12);
      return;
    }
    setSettings((prev) =>
      prev ? { ...prev, sessionIdleMinutes: idle, sessionAbsoluteHours: absolute } : prev,
    );
    setLimitState("saved");
    window.setTimeout(() => setLimitState("idle"), 1500);
  }

  const limitStripe =
    limitState === "saving"
      ? " inline-field-saving"
      : limitState === "saved"
        ? " inline-field-saved"
        : limitState === "error"
          ? " inline-field-error"
          : "";

  async function runMigration() {
    setMigrating(true);
    setMigrateOutput(null);
    setMigrateSuccess(null);
    const res = await fetch("/api/admin/migrate", { method: "POST" });
    const data = await res.json();
    setMigrateOutput(data.output ?? []);
    setMigrateSuccess(data.success === true);
    setMigrating(false);
    fetch("/api/admin/migrate").then((r) => r.ok ? r.json() : null).then((d) => { if (d) setMigrateStatus(d); });
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="font-heading text-xs text-primary neon-glow uppercase tracking-widest">
          {t.settings.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.settings.subtitle}</p>
      </div>

      {/* Datenbank-Migration */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground border-b border-border pb-2">
          {t.settings.database}
        </h3>
        <div className="rounded-lg border border-border bg-card px-4 py-4 space-y-4">
          {/* flex-wrap: with shrink-0 on the button and a long label the row was
              34 px wider than the card on a 390 px phone. */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">{t.settings.migration}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {migrateStatus
                  ? migrateStatus.hasFailed
                    ? t.settings.migrationFailed
                    : `${t.settings.migrationApplied.replace("{count}", String(migrateStatus.applied))}${migrateStatus.lastMigration ? ` · ${t.settings.migrationLast}: ${migrateStatus.lastMigration}` : ""}`
                  : t.settings.migrationLoadingStatus}
              </p>
            </div>
            <button
              onClick={runMigration}
              disabled={migrating}
              className="shrink-0 retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition"
            >
              {migrating ? (
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  {t.settings.migrationRunning}
                </span>
              ) : t.settings.runMigration}
            </button>
          </div>

          {/* Progress bar */}
          {(migrating || migrateSuccess !== null) && (
            <div className={`relative h-6 w-full rounded-full overflow-hidden flex items-center justify-center ${
              migrating ? "bg-border" : migrateSuccess ? "bg-status-ok/20" : "bg-destructive/20"
            }`}>
              {migrating && (
                <div className="absolute inset-y-0 w-1/3 bg-primary rounded-full animate-[progress_1.5s_ease-in-out_infinite]" />
              )}
              {!migrating && migrateSuccess !== null && (
                <span className={`relative z-10 text-[10px] font-medium ${migrateSuccess ? "text-status-ok-text" : "text-destructive-text"}`}>
                  {migrateSuccess ? t.settings.migrationSuccess : t.settings.migrationError}
                </span>
              )}
            </div>
          )}

          {migrateOutput && (
            <div className="rounded-md bg-muted border border-border p-3 max-h-48 overflow-y-auto">
              {migrateOutput.map((line, i) => (
                <MigrationLogLine key={i} line={line} />
              ))}
            </div>
          )}
        </div>
      </section>

      <MailProbe />

      {/* Quellen */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground border-b border-border pb-2">
          Quellen
        </h3>

        {/* Freie Quellen */}
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Kostenlos · Immer aktiv</p>
        <div className="rounded-lg border border-border bg-card divide-y divide-border">
          {FREE_SOURCES.map((src) => (
            <div key={src.label} className="flex items-center gap-3 px-4 py-3">
              <span className="text-xl shrink-0">{src.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-foreground">{src.label}</span>
                  {src.categories.map((c) => (
                    <span key={c} className="rounded-full bg-muted border border-border px-2 py-0.5 text-[10px] text-muted-foreground">{c}</span>
                  ))}
                  <span className="rounded-full bg-status-ok/10 border border-status-ok/40 px-2 py-0.5 text-[10px] text-status-ok-text">
                    Aktiv
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{src.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* API-Key-Quellen */}
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground pt-2">API-Key (teilweise optional)</p>
        {SERVICES.map((service) => {
          const isSet = settings?.[service.key] === true;
          const isExpanded = expandOverrides[service.key] ?? !isSet;
          const currentValue = keys[service.key] ?? "";

          return (
            <div key={service.key} className="rounded-lg border border-border bg-card overflow-hidden">
              <button
                onClick={() => setExpandOverrides((o) => ({ ...o, [service.key]: !isExpanded }))}
                aria-expanded={isExpanded}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition"
              >
                <span className="text-xl shrink-0">{service.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground">{service.label}</span>
                    {service.categories.map((c) => (
                      <span key={c} className="rounded-full bg-muted border border-border px-2 py-0.5 text-[10px] text-muted-foreground">{c}</span>
                    ))}
                    {isSet ? (
                      <span className="rounded-full bg-status-ok/10 border border-status-ok/40 px-2 py-0.5 text-[10px] text-status-ok-text">
                        Aktiv
                      </span>
                    ) : "optional" in service && service.optional ? (
                      <span className="rounded-full bg-status-ok/10 border border-status-ok/40 px-2 py-0.5 text-[10px] text-status-ok-text">
                        Aktiv (kein Key)
                      </span>
                    ) : (
                      <span className="rounded-full bg-status-warn/10 border border-status-warn/40 px-2 py-0.5 text-[10px] text-status-warn-text">
                        Key fehlt
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{service.description}</p>
                </div>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {isExpanded && (
                <div className="border-t border-border px-4 pb-4 pt-3 space-y-4 bg-muted/20">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
                      {t.settings.instructions}
                    </p>
                    <ol className="space-y-1.5">
                      {service.steps.map((step, i) => (
                        <li key={i} className="flex gap-2 text-xs text-muted-foreground">
                          <span className="text-primary font-mono shrink-0 w-4">{i + 1}.</span>
                          <span className="min-w-0 break-words">{step}</span>
                        </li>
                      ))}
                    </ol>
                    <a
                      href={service.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tap-link max-w-full gap-1 break-all text-xs text-accent hover:underline mt-2"
                    >
                      → {service.url.replace("https://", "").split("/")[0]} {t.settings.open}
                    </a>
                  </div>

                  <form
                    onSubmit={(e) => { e.preventDefault(); void saveKey(service.key); }}
                    className="flex flex-wrap gap-2"
                  >
                    <input
                      type="password"
                      value={currentValue}
                      onChange={(e) => setKeys((k) => ({ ...k, [service.key]: e.target.value }))}
                      placeholder={isSet ? t.settings.newKeyPlaceholder : t.settings.enterKeyPlaceholder}
                      className="retro-field min-w-0 flex-1 rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                      required
                    />
                    <SaveButton
                      state={savingKey === service.key ? keySave.state : "idle"}
                      disabled={!currentValue}
                      className="whitespace-nowrap"
                    />
                    {isSet && (
                      <button
                        type="button"
                        onClick={() => void probeKey(service.key)}
                        disabled={probing !== null || savingKey === service.key}
                        className="retro-btn rounded-md border border-border px-3 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-50 transition"
                      >
                        {probing === service.key ? t.settings.probeRunning : t.settings.probe}
                      </button>
                    )}
                    {isSet && (
                      <button
                        type="button"
                        onClick={() => void clearKey(service.key)}
                        disabled={savingKey === service.key}
                        className="retro-btn rounded-md border border-destructive/50 px-3 py-2 text-xs text-destructive-text hover:bg-destructive/10 disabled:opacity-50 transition"
                      >
                        {t.common.delete}
                      </button>
                    )}
                  </form>

                  {/* The service's own words, unchanged. "401 Invalid API key"
                      says what to change; "Verbindung fehlgeschlagen" does
                      not. Same reasoning as the test mail. */}
                  {probeResult[service.key] && (
                    <p
                      role="status"
                      className={`mt-2 rounded-md border p-2 text-xs ${
                        probeResult[service.key].status === "ok"
                          ? "border-status-ok/40 bg-status-ok/10 text-status-ok-text"
                          : probeResult[service.key].status === "notConfigured"
                            ? "border-border bg-muted text-muted-foreground"
                            : "border-border border-l-[3px] border-l-destructive bg-destructive/8 text-foreground"
                      }`}
                    >
                      {probeResult[service.key].status === "ok" && t.settings.probeOk}
                      {probeResult[service.key].status === "notConfigured" && t.settings.probeNoKey}
                      {probeResult[service.key].status === "failed" && (
                        <>
                          <span aria-hidden="true" className="text-destructive-text">⚠ </span>
                          {t.settings.probeFailed}
                          {probeResult[service.key].httpStatus
                            ? ` (HTTP ${probeResult[service.key].httpStatus})`
                            : ""}
                          {probeResult[service.key].message ? (
                            <span className="mt-1 block font-mono break-all opacity-90">
                              {probeResult[service.key].message}
                            </span>
                          ) : null}
                        </>
                      )}
                    </p>
                  )}

                  {keyError && savingKey === null && (
                    <p className="mt-2 text-xs text-destructive-text">{keyError}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* App Settings */}
      <section className="space-y-4">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground border-b border-border pb-2">
          {t.settings.appSettings}
        </h3>

        <div className="rounded-lg border border-border bg-card px-4 py-4 space-y-5">
          {/* Language */}
          <div>
            <p className="text-sm font-medium text-foreground mb-1">{t.settings.language}</p>
            <p className="text-xs text-muted-foreground mb-3">{t.settings.languageHint}</p>
            <div className="flex gap-2">
              {(["de", "en", "fr"] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => {
                    const previous = interfaceLanguage;
                    setInterfaceLanguage(lang);
                    void saveSetting("interfaceLanguage", lang, () => setInterfaceLanguage(previous), LANGUAGE_NAMES[previous]);
                  }}
                  className={`flex-1 rounded-md border py-2 text-xs transition flex items-center justify-center gap-1.5 ${
                    interfaceLanguage === lang
                      ? "border-primary bg-primary/10 text-primary-text"
                      : "border-border text-muted-foreground hover:border-border hover:text-foreground"
                  }`}
                >
                  <span className="text-sm leading-none">{lang === "de" ? "🇩🇪" : lang === "en" ? "🇬🇧" : "🇫🇷"}</span>
                  <span>{LANGUAGE_NAMES[lang]}</span>
                </button>
              ))}
            </div>
            {settingErrorFor("interfaceLanguage")}
          </div>

          <div className="border-t border-border" />

          {/* Font size */}
          <div>
            <p className="text-sm font-medium text-foreground mb-1">{t.settings.fontSize}</p>
            <p className="text-xs text-muted-foreground mb-3">{t.settings.fontSizeHint}</p>
            <div className="flex gap-2">
              {(["small", "medium", "large"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    const previous = fontSize;
                    setFontSize(s);
                    applyFontSizeClass(s);
                    void saveSetting(
                      "fontSize",
                      s,
                      () => { setFontSize(previous); applyFontSizeClass(previous); },
                      fontLabel(previous),
                    );
                  }}
                  className={`flex-1 rounded-md border py-2 text-xs transition ${
                    fontSize === s
                      ? "border-primary bg-primary/10 text-primary-text"
                      : "border-border text-muted-foreground hover:border-border hover:text-foreground"
                  }`}
                >
                  {fontLabel(s)}
                </button>
              ))}
            </div>
            {settingErrorFor("fontSize")}
          </div>

          <div className="border-t border-border" />

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-foreground">{t.settings.mfa}</p>
                <p className="text-xs text-muted-foreground">{t.settings.mfaHint}</p>
              </div>
              <button
                onClick={() => {
                  const previous = requireMfa;
                  setRequireMfa(!previous);
                  void saveSetting(
                    "requireMfa",
                    !previous,
                    () => setRequireMfa(previous),
                    previous ? t.settings.mfaOn : t.settings.mfaOff,
                  );
                }}
                className={`tap-extend relative w-11 h-6 shrink-0 rounded-full transition-colors border border-border ${requireMfa ? "bg-primary" : "bg-muted"}`}
              >
                <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${requireMfa ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>
            {settingErrorFor("requireMfa")}
            {/* Remove with 1.11: the switch is stored but nothing enforces it
                yet (docs/Roadmap.md, 1.10.2 and 1.11). The colour sits on the edge
                and the fill, the text stays normal: the same form as every
                warning box with running text (--status-warn, since 1.10.4). */}
            <p className="rounded-r-md border-l-[3px] border-status-warn bg-status-warn/8 px-3 py-2 text-xs text-foreground">
              <span className="font-semibold">{t.settings.mfaNotEnforcedTitle}</span> {t.settings.mfaNotEnforcedBody}
            </p>
          </div>

          <div className="border-t border-border" />

          {/* Two deadlines, the earlier one wins. Out-of-range values are
              refused by the endpoint rather than quietly clamped. */}
          <div>
            <p className="text-sm font-medium text-foreground mb-1">{t.settings.sessionLimits}</p>
            <p className="text-xs text-muted-foreground mb-3">{t.settings.sessionLimitsHint}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs text-muted-foreground">{t.settings.sessionIdle}</span>
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={idleMinutes}
                  onChange={(e) => setIdleMinutes(Number(e.target.value))}
                  onBlur={() => { if (idleMinutes !== settings?.sessionIdleMinutes) void saveSessionLimits(idleMinutes, absoluteHours); }}
                  className={`mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none${limitStripe}`}
                />
                <span className="text-[11px] text-muted-foreground">{t.settings.sessionIdleUnit}</span>
              </label>
              <label className="block">
                <span className="text-xs text-muted-foreground">{t.settings.sessionAbsolute}</span>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={absoluteHours}
                  onChange={(e) => setAbsoluteHours(Number(e.target.value))}
                  onBlur={() => { if (absoluteHours !== settings?.sessionAbsoluteHours) void saveSessionLimits(idleMinutes, absoluteHours); }}
                  className={`mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none${limitStripe}`}
                />
                <span className="text-[11px] text-muted-foreground">{t.settings.sessionAbsoluteUnit}</span>
              </label>
            </div>
            {limitError && (
              <p className="mt-2 text-xs text-destructive-text">{t.settings.sessionLimitsRejected}</p>
            )}
          </div>

          <div className="border-t border-border" />

          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">{t.settings.donation}</p>
            <div className="flex items-center gap-4">
              {donationQr && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={donationQr} alt="PayPal QR Code" className="w-20 h-20 rounded-lg shrink-0" />
              )}
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-muted-foreground">{t.settings.donationHint}</p>
                <a
                  href={DONATION_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap-link break-all text-sm text-primary hover:underline transition-colors"
                >
                  {DONATION_URL.replace("https://", "")}
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-4 space-y-2">
            <p className="text-sm font-medium text-foreground">{t.settings.github}</p>
            <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-muted-foreground shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <a
              href="https://github.com/derwohat/RetroMan"
              target="_blank"
              rel="noopener noreferrer"
              className="tap-link break-all text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              github.com/derwohat/RetroMan
            </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
