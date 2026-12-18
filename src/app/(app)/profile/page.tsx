"use client";

import { useState, useEffect, useRef, useCallback, type FormEvent } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useTranslations } from "@/components/LanguageProvider";
import { useSaveState } from "@/components/ui/SaveButton";
import { useDirty } from "@/components/ui/useDirty";
import { errorText } from "@/lib/api/errorText";
import { TagsTab } from "./_components/TagsTab";
import { DEFAULT_REGION, REGIONS, isRegion, type Region } from "@/lib/region/region";
import { CardPanel } from "@/components/ui/CardPanel";
import { TabBar, type TabBarEntry } from "@/components/ui/TabBar";
import { useTabParam } from "@/hooks/useTabParam";
import { PROFILE_TABS, type TabId } from "@/lib/tabs/pageTabs";

type Profile = { id: string; name: string; email: string; role: string; preferredLanguage: string; preferredRegion: string; mfaEnabled: boolean };

const LANGUAGES = [
  { value: "de", label: "Deutsch" },
  { value: "en", label: "English" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <CardPanel title={title} level={3}>
      {children}
    </CardPanel>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs text-muted-foreground uppercase tracking-wider">{label}</label>
      {children}
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function ProfilePage() {
  const { t } = useTranslations();
  const [activeTab, setActiveTab] = useTabParam(PROFILE_TABS);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [lang, setLang] = useState("de");
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const profileSave = useSaveState();
  const [saveError, setSaveError] = useState("");
  // "Changed" = the three fields differ from the last saved state, by value
  // (Codebook "Karte mit Kopfband: Speichern erscheint bei Änderung").
  const profileDirty = useDirty({ name, lang, region });
  const markProfileClean = profileDirty.markClean;

  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");

  const [mfaQr, setMfaQr] = useState<string | null>(null);
  const [mfaToken, setMfaToken] = useState("");
  const [mfaLoading, setMfaLoading] = useState(false);
  const [mfaMsg, setMfaMsg] = useState("");
  const [mfaError, setMfaError] = useState("");
  const [mfaDisableToken, setMfaDisableToken] = useState("");
  const [showDisable, setShowDisable] = useState(false);

  const [colorTheme, setColorTheme] = useState<"retro80s" | "retro90s" | "modern">("retro80s");
  const [isDark, setIsDark] = useState(true);

  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState("");
  const [importError, setImportError] = useState("");
  const importFileRef = useRef<HTMLInputElement>(null);

  /**
   * Set the form fields and the "saved" baseline in ONE step, after loading and
   * after saving: React batches both into a single render, so the card never
   * shows "changed" for a moment.
   */
  const applyProfile = useCallback((d: Profile): void => {
    const nextRegion = isRegion(d.preferredRegion) ? d.preferredRegion : DEFAULT_REGION;
    setProfile(d);
    setName(d.name);
    setLang(d.preferredLanguage);
    setRegion(nextRegion);
    markProfileClean({ name: d.name, lang: d.preferredLanguage, region: nextRegion });
  }, [markProfileClean]);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.ok ? r.json() : null)
      .then((d: Profile | null) => {
        if (d) applyProfile(d);
      });
    const storedTheme = localStorage.getItem("colorTheme") as "retro80s" | "retro90s" | "modern" | null;
    if (storedTheme) setColorTheme(storedTheme);
    setIsDark(localStorage.getItem("theme") !== "light");
  }, [applyProfile]);

  function applyColorTheme(theme: "retro80s" | "retro90s" | "modern") {
    setColorTheme(theme);
    localStorage.setItem("colorTheme", theme);
    document.documentElement.setAttribute("data-theme", theme);
  }

  function applyDarkMode(dark: boolean) {
    setIsDark(dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", dark);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    // Enter in the name field submits the form even when the chip is not there.
    if (!profileDirty.dirty) return;
    setSaveError("");
    try {
      await profileSave.run(async () => {
        const res = await fetch("/api/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, preferredLanguage: lang, preferredRegion: region }),
        });
        if (!res.ok) throw new Error(await errorText(res, t.common.error));
        applyProfile((await res.json()) as Profile);
      });
    } catch (error) {
      // The failure case is not animated and does not vanish; it stays
      // until something changes.
      setSaveError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    setPwError(""); setPwMsg("");
    if (pwNew !== pwConfirm) { setPwError(t.profile.passwordMismatch); return; }
    if (pwNew.length < 8) { setPwError(t.profile.passwordTooShort); return; }
    setPwSaving(true);
    const res = await fetch("/api/user/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pwCurrent, newPassword: pwNew }),
    });
    setPwSaving(false);
    if (res.ok) {
      setPwCurrent(""); setPwNew(""); setPwConfirm("");
      // The change ended every session for this account, including this one.
      // Sign out deliberately instead of leaving a dead token behind that
      // would fail on the next click without explanation.
      setPwMsg(t.profile.passwordChangedSignOut);
      await signOut({ redirect: false });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full navigation drops the stale client session; router.push would keep it
      window.location.href = "/login?pwchanged=1";
      return;
    }
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (d.error === "CurrentPasswordWrong") setPwError(t.profile.currentPasswordWrong);
    else if (d.error === "PasswordTooShort") setPwError(t.profile.passwordTooShort);
    else setPwError(t.profile.changeError);
  }

  async function startMfaSetup() {
    setMfaLoading(true); setMfaError(""); setMfaMsg("");
    let res: Response;
    try {
      res = await fetch("/api/auth/mfa/setup");
    } catch {
      setMfaLoading(false);
      setMfaError(t.profile.mfaSetupError);
      return;
    }
    setMfaLoading(false);
    if (res.ok) { const { qrDataUrl } = await res.json(); setMfaQr(qrDataUrl); setMfaToken(""); }
    else {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      setMfaError(d.error ?? t.profile.mfaSetupError);
    }
  }

  async function verifyMfa(e: FormEvent) {
    e.preventDefault();
    setMfaLoading(true); setMfaError("");
    const res = await fetch("/api/auth/mfa/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: mfaToken }),
    });
    setMfaLoading(false);
    if (res.ok) {
      setMfaMsg(t.profile.mfaActivated); setMfaQr(null); setMfaToken("");
      setProfile((p) => p ? { ...p, mfaEnabled: true } : p);
    } else {
      const d = await res.json().catch(() => ({}));
      setMfaError((d as { error?: string }).error ?? t.profile.mfaInvalidCode);
    }
  }

  async function disableMfa(e: FormEvent) {
    e.preventDefault();
    setMfaLoading(true); setMfaError("");
    const res = await fetch("/api/auth/mfa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: mfaDisableToken }),
    });
    setMfaLoading(false);
    if (res.ok) {
      setMfaMsg(t.profile.mfaDeactivated); setShowDisable(false); setMfaDisableToken("");
      setProfile((p) => p ? { ...p, mfaEnabled: false } : p);
    } else {
      const d = await res.json().catch(() => ({}));
      setMfaError((d as { error?: string }).error ?? t.profile.mfaInvalidCode);
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true); setImportMsg(""); setImportError("");
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      const data = await res.json();
      if (res.ok) {
        setImportMsg(t.profile.importSuccess.replace("{created}", String(data.created)).replace("{skipped}", String(data.skipped)));
      } else {
        setImportError(data.error ?? t.profile.importError);
      }
    } catch {
      setImportError(t.profile.importInvalidJson);
    } finally {
      setImporting(false);
      if (importFileRef.current) importFileRef.current.value = "";
    }
  }

  // Split in lib/tabs/pageTabs.ts (artifact section G, variant G1): the
  // former tab "Profil" carried four cards and lost export and privacy to
  // "Daten".
  const tabs: TabBarEntry<TabId<typeof PROFILE_TABS>>[] = [
    { id: "profil",     label: t.profile.tabProfil },
    { id: "daten",      label: t.profile.tabDaten },
    { id: "sicherheit", label: t.profile.tabSicherheit },
    { id: "tags",       label: t.profile.tabTags },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-heading text-xs text-primary-text-strong neon-glow uppercase tracking-widest">{t.profile.title}</h2>
        {profile && <p className="mt-1 text-sm text-muted-foreground">{profile.email}</p>}
      </div>

      {/* Shared tab bar (components/ui/TabBar.tsx), moved out of this page
          unchanged so every page with tabs looks the same. */}
      <TabBar label={t.profile.title} tabs={tabs} active={activeTab} onSelect={setActiveTab} />

      {/* ── PROFIL TAB ── */}
      {activeTab === "profil" && (
        <div className="max-w-xl space-y-8">
          {/* The card is the form: the chip in the band is a real submit, so the
              browser checks `required` first. It appears only while something is
              unsaved (Codebook "Karte mit Kopfband: Speichern erscheint bei
              Änderung"); the error stays in the body and the chip stays. */}
          <CardPanel
            title={t.profile.personalData}
            level={3}
            bodyClassName="space-y-4"
            onSubmit={handleSave}
            save={{ dirty: profileDirty.dirty, state: profileSave.state }}
          >
            {saveError && <p role="alert" className="text-xs text-destructive-text">{saveError}</p>}
            <Field label={t.profile.name}>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="retro-field w-full" required />
            </Field>
            <Field label={t.profile.email} hint={t.profile.emailHint}>
              <input type="email" value={profile?.email ?? ""} disabled className="retro-field w-full opacity-50 cursor-not-allowed" />
            </Field>
            <Field label={t.profile.language}>
              <select value={lang} onChange={(e) => setLang(e.target.value)} className="retro-field w-full">
                {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </Field>
            <Field label={t.region.title} hint={t.region.profileHint}>
              <select
                value={region}
                onChange={(e) => { if (isRegion(e.target.value)) setRegion(e.target.value); }}
                className="retro-field w-full"
              >
                {REGIONS.map((r) => <option key={r} value={r}>{r} · {t.region.zones[r]}</option>)}
              </select>
            </Field>
          </CardPanel>

          <Section title={t.profile.appearance}>
            <p className="text-xs text-muted-foreground">{t.profile.appearanceHint}</p>
            <div className="grid grid-cols-3 gap-3">
              {([
                { id: "retro80s", label: t.profile.themeRetro80s, hint: t.profile.themeRetro80sHint, swatches: ["#0d0b1e", "#ff2d95", "#00f5d4", "#161429"] },
                { id: "retro90s", label: t.profile.themeRetro90s, hint: t.profile.themeRetro90sHint, swatches: ["#0e0e0e", "#e94560", "#f5a623", "#1a1a1a"] },
                { id: "modern",   label: t.profile.themeModern,   hint: t.profile.themeModernHint,   swatches: ["#0f172a", "#6366f1", "#06b6d4", "#1e293b"] },
              ] as const).map((th) => (
                <button key={th.id} onClick={() => applyColorTheme(th.id)}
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
              <button onClick={() => applyDarkMode(true)}
                className={`rounded-md border px-3 py-1.5 text-xs transition ${isDark ? "border-primary bg-primary/10 text-primary-text" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                {t.profile.darkMode}
              </button>
              <button onClick={() => applyDarkMode(false)}
                className={`rounded-md border px-3 py-1.5 text-xs transition ${!isDark ? "border-primary bg-primary/10 text-primary-text" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                {t.profile.lightMode}
              </button>
            </div>
          </Section>
        </div>
      )}

      {/* ── DATEN TAB ── */}
      {activeTab === "daten" && (
        <div className="max-w-xl space-y-8">
          <Section title={t.profile.exportTitle}>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground mb-3">{t.profile.exportHint}</p>
                <div className="flex flex-wrap gap-2">
                  <a href="/api/export?format=json" download className="inline-flex items-center retro-btn rounded-md border border-border px-4 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition">{t.profile.exportJson}</a>
                  <a href="/api/export?format=csv" download className="inline-flex items-center retro-btn rounded-md border border-border px-4 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition">{t.profile.exportCsv}</a>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-xs text-muted-foreground mb-3">{t.profile.importHint}</p>
                <div className="flex items-center gap-3 flex-wrap">
                  <button type="button" onClick={() => importFileRef.current?.click()} disabled={importing}
                    className="retro-btn rounded-md border border-border px-4 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition disabled:opacity-50">
                    {importing ? t.profile.importing : t.profile.importBtn}
                  </button>
                  <input ref={importFileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
                  {importMsg && <span className="text-xs text-status-ok-text">{importMsg}</span>}
                  {importError && <span className="text-xs text-destructive-text">{importError}</span>}
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">{t.profile.importNote}</p>

                {/* Codebook: the format belongs next to the button, with an
                    example — a list of field names leaves open what the file
                    around them looks like. */}
                <div className="mt-3 rounded-md border border-border bg-muted/30 px-3 py-2.5 space-y-2">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t.profile.importFormatTitle}
                  </p>
                  <p className="text-[11px] leading-5 text-foreground">{t.profile.importFormatRequired}</p>
                  <p className="text-[11px] leading-5 text-muted-foreground break-words">{t.profile.importFormatOptional}</p>
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {t.profile.importFormatExample}
                    </p>
                    <pre className="overflow-x-auto rounded bg-black/30 p-2 font-mono text-[10px] leading-4 text-muted-foreground">
{`{
  "items": [
    {
      "title": "Zelda: Ocarina of Time",
      "collection": "Konsolenspiele",
      "year": 1998,
      "condition": "VERY_GOOD",
      "purchasePrice": 24.55,
      "purchaseDate": "2026-10-19"
    }
  ]
}`}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-xs text-muted-foreground mb-3">{t.profile.importTableHint}</p>
                <Link href="/profile/import" className="inline-flex items-center retro-btn rounded-md border border-border px-4 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition">
                  {t.profile.importTableBtn}
                </Link>
              </div>
            </div>
          </Section>

          <Section title={t.profile.gdprTitle}>
            <p className="text-xs text-muted-foreground">{t.profile.gdprHint}</p>
            <a href="/api/export?format=gdpr" download className="inline-flex items-center retro-btn rounded-md border border-border px-4 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary-text-strong transition">
              {t.profile.gdprDownload}
            </a>
            <p className="text-xs">
              <a href="/privacy" className="text-muted-foreground underline hover:text-primary-text-strong">{t.privacy.title}</a>
            </p>
          </Section>
        </div>
      )}

      {/* ── SICHERHEIT TAB ── */}
      {activeTab === "sicherheit" && (
        <div className="max-w-xl space-y-8">
          <Section title={t.profile.changePassword}>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              {([t.profile.currentPassword, t.profile.newPassword, t.profile.confirmPassword] as const).map((label, i) => {
                const val = [pwCurrent, pwNew, pwConfirm][i];
                const setter = [setPwCurrent, setPwNew, setPwConfirm][i];
                // Only "new-password" makes iOS offer a strong password and keep it
                // afterwards; on the current one it would offer to overwrite it.
                const complete = i === 0 ? "current-password" : "new-password";
                return (
                  <Field key={label} label={label}>
                    <input type="password" autoComplete={complete} value={val} onChange={(e) => setter(e.target.value)} className="retro-field w-full" required />
                  </Field>
                );
              })}
              {pwError && <p className="text-xs text-destructive-text">{pwError}</p>}
              <div className="flex items-center gap-3">
                <button type="submit" disabled={pwSaving} className="retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition">
                  {pwSaving ? t.profile.changingPassword : t.profile.changePasswordBtn}
                </button>
                {pwMsg && <span className="text-xs text-status-ok-text">{pwMsg}</span>}
              </div>
            </form>
          </Section>

          <Section title={t.profile.mfaTitle}>
            <p className="text-xs text-muted-foreground">
              {profile?.mfaEnabled ? t.profile.mfaActiveHint : t.profile.mfaInactiveHint}
            </p>
            {mfaMsg && <p className="text-xs text-status-ok-text">{mfaMsg}</p>}
            {mfaError && <p className="text-xs text-destructive-text">{mfaError}</p>}
            {!profile?.mfaEnabled && !mfaQr && (
              <button onClick={startMfaSetup} disabled={mfaLoading} className="retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition">
                {mfaLoading ? t.profile.mfaLoading : t.profile.mfaSetup}
              </button>
            )}
            {!profile?.mfaEnabled && mfaQr && (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">{t.profile.mfaScanHint}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mfaQr} alt="QR Code" className="w-40 h-40 rounded-lg border border-border" />
                <form onSubmit={verifyMfa} className="flex gap-2">
                  <input type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={mfaToken}
                    onChange={(e) => setMfaToken(e.target.value.replace(/\D/g, ""))} placeholder="123456"
                    className="retro-field w-32 font-mono text-center tracking-widest" required />
                  <button type="submit" disabled={mfaLoading || mfaToken.length !== 6} className="retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition">
                    {mfaLoading ? t.profile.mfaVerifying : t.profile.mfaConfirm}
                  </button>
                  <button type="button" onClick={() => setMfaQr(null)} className="text-xs text-muted-foreground hover:text-foreground">{t.profile.mfaCancel}</button>
                </form>
              </div>
            )}
            {profile?.mfaEnabled && !showDisable && (
              <button onClick={() => { setShowDisable(true); setMfaError(""); }} className="rounded-md border border-destructive/50 px-4 py-2 text-xs font-medium text-destructive-text uppercase tracking-wider hover:bg-destructive/10 transition">
                {t.profile.mfaDisable}
              </button>
            )}
            {profile?.mfaEnabled && showDisable && (
              <form onSubmit={disableMfa} className="space-y-3">
                <p className="text-xs text-muted-foreground">{t.profile.mfaDisableHint}</p>
                <div className="flex gap-2">
                  <input type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={mfaDisableToken}
                    onChange={(e) => setMfaDisableToken(e.target.value.replace(/\D/g, ""))} placeholder="123456"
                    className="retro-field w-32 font-mono text-center tracking-widest" required />
                  <button type="submit" disabled={mfaLoading || mfaDisableToken.length !== 6} className="rounded-md border border-destructive px-4 py-2 text-xs font-medium text-destructive-text uppercase tracking-wider hover:bg-destructive/10 disabled:opacity-50 transition">
                    {mfaLoading ? t.profile.mfaDisabling : t.profile.mfaDisableBtn}
                  </button>
                  <button type="button" onClick={() => setShowDisable(false)} className="text-xs text-muted-foreground hover:text-foreground">{t.profile.mfaCancel}</button>
                </div>
              </form>
            )}
          </Section>

          <AccountDeleteSection onDeleted={() => signOut({ callbackUrl: "/login?geloescht=1" })} />
        </div>
      )}

      {/* ── TAGS TAB ── */}
      {activeTab === "tags" && (
        <div className="max-w-3xl">
          <TagsTab />
        </div>
      )}
    </div>
  );
}

function AccountDeleteSection({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useTranslations();
  const [step, setStep] = useState<"idle" | "confirm">("idle");
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    setDeleting(true); setError("");
    const res = await fetch("/api/me/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setDeleting(false);
    if (res.ok) { onDeleted(); }
    else {
      const d = await res.json().catch(() => ({}));
      setError((d as { error?: string }).error ?? t.profile.deleteAccountError);
    }
  }

  return (
    <div className="rounded-xl border border-destructive/30 bg-card p-6 space-y-3">
      <h3 className="text-sm font-medium text-destructive-text">{t.profile.deleteAccountTitle}</h3>
      <p className="text-xs text-muted-foreground">{t.profile.deleteAccountHint}</p>
      {step === "idle" && (
        <button onClick={() => setStep("confirm")}
          className="rounded-md border border-destructive/50 px-4 py-2 text-xs font-medium text-destructive-text uppercase tracking-wider hover:bg-destructive/10 transition">
          {t.profile.deleteAccountBtn}
        </button>
      )}
      {step === "confirm" && (
        <form onSubmit={handleDelete} className="space-y-3">
          <p className="text-xs text-destructive-text font-medium">{t.profile.deleteAccountConfirm}</p>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="retro-field w-full" placeholder={t.profile.deleteAccountPasswordPlaceholder}
            required autoComplete="current-password" />
          {error && <p className="text-xs text-destructive-text">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={deleting || !password}
              className="rounded-md bg-destructive px-4 py-2 text-xs font-medium text-destructive-foreground uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition">
              {deleting ? t.profile.deleteAccountDeleting : t.profile.deleteAccountPermDelete}
            </button>
            <button type="button" onClick={() => { setStep("idle"); setPassword(""); setError(""); }} className="text-xs text-muted-foreground hover:text-foreground">
              {t.profile.mfaCancel}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
