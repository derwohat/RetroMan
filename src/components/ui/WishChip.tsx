"use client";

import type { ReactNode } from "react";
import { useTranslations } from "@/components/LanguageProvider";

/** The small "wishlist" badge shown beside an entry that is wished for, not owned (1.20). */
export function WishChip({ className = "" }: { className?: string }): ReactNode {
  const { t } = useTranslations();
  return (
    <span
      className={`inline-block rounded-full border border-dashed border-primary/55 bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-primary-text-strong ${className}`}
    >
      {t.item.wishlist}
    </span>
  );
}
