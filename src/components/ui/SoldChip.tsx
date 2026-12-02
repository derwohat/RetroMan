"use client";

import type { ReactNode } from "react";
import { useTranslations } from "@/components/LanguageProvider";

/** The small "sold" badge shown beside an entry that has been sold (1.19). */
export function SoldChip({ className = "" }: { className?: string }): ReactNode {
  const { t } = useTranslations();
  return (
    <span
      className={`inline-block rounded-full border border-status-warn/45 bg-status-warn/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-status-warn-text ${className}`}
    >
      {t.item.sold}
    </span>
  );
}
