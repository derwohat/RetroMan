"use client";

import { MailProbe } from "@/components/admin/MailProbe";
import { useTranslations } from "@/components/LanguageProvider";

/**
 * Einstellungen › Benachrichtigungen (Codebook "Benachrichtigungskanäle",
 * Harmonisierung 21.12.2026): one foldable card per route, closed by default.
 * RetroMan has one route, mail; a second one gets its own card here. No tabs
 * and no "Wer bekommt was" matrix: that exists only where people choose per
 * event (KONTOR).
 */
export default function NotificationsPage() {
  const { t } = useTranslations();
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-heading text-xs text-primary-text-strong neon-glow uppercase tracking-widest">
          {t.settings.notifyTitle}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.settings.notifySubtitle}</p>
      </div>
      <MailProbe />
    </div>
  );
}
