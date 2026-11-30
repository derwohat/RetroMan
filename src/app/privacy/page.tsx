"use client";

import Link from "next/link";
import { useStandaloneTranslations } from "@/hooks/useStandaloneTranslations";

// The services the server really asks (src/lib/metadata and the cover lookups).
// Names, not translations — only the "and" before the last one is.
const EXTERNAL_SOURCES: readonly string[] = [
  "Open Library",
  "Discogs",
  "TheGamesDB",
  "TMDB",
  "OMDb",
  "ComicVine",
  "Google Books",
  "Wikipedia",
  "MangaDex",
  "UPCitemdb",
  "OpenGTINdb",
];

function joinWithAnd(names: readonly string[], and: string): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`;
}

/**
 * The privacy explanation, in plain words, for whoever was invited.
 *
 * Public on purpose (PUBLIC_PATHS in proxy.ts): a relative who has not signed
 * in yet should be able to read what happens to their data first. It shows no
 * operator data and no settings — every instance is self-hosted and the
 * operator is the person who sent the invitation.
 *
 * The text is static and holds nothing from the database, so it is safe to
 * show without a session. Language comes from the browser's saved choice, as
 * on the other pages before the sign-in.
 */
export default function PrivacyPage() {
  const { t } = useStandaloneTranslations();
  const p = t.privacy;
  const sources = joinWithAnd(EXTERNAL_SOURCES, p.sourcesAnd);

  return (
    <main className="min-h-viewport bg-background grid-bg px-4 py-8">
      <article className="mx-auto w-full max-w-2xl space-y-6 rounded-xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <header className="space-y-2">
          <p className="text-[28px] font-bold leading-tight tracking-tight" aria-hidden="true">
            <span className="text-primary">Retro</span>
            <span className="text-foreground">Man</span>
          </p>
          <h1 className="text-lg font-semibold text-foreground">{p.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{p.intro}</p>
        </header>

        <section aria-labelledby="privacy-stored" className="space-y-3">
          <h2 id="privacy-stored" className="text-sm font-semibold text-foreground">{p.storedTitle}</h2>
          <dl className="space-y-3 text-sm">
            {p.stored.map((entry) => (
              <div key={entry.label}>
                <dt className="font-medium text-foreground">{entry.label}</dt>
                <dd className="leading-relaxed text-muted-foreground">{entry.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="privacy-howlong" className="space-y-3">
          <h2 id="privacy-howlong" className="text-sm font-semibold text-foreground">{p.howLongTitle}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {p.howLong.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </section>

        <section aria-labelledby="privacy-external" className="space-y-3">
          <h2 id="privacy-external" className="text-sm font-semibold text-foreground">{p.externalTitle}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {p.external.map((line) => <li key={line}>{line.replace("{sources}", sources)}</li>)}
          </ul>
        </section>

        <section aria-labelledby="privacy-cando" className="space-y-3">
          <h2 id="privacy-cando" className="text-sm font-semibold text-foreground">{p.canDoTitle}</h2>
          <dl className="space-y-3 text-sm">
            {p.canDo.map((entry) => (
              <div key={entry.label}>
                <dt className="font-medium text-foreground">{entry.label}</dt>
                <dd className="leading-relaxed text-muted-foreground">{entry.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="privacy-no" className="space-y-3">
          <h2 id="privacy-no" className="text-sm font-semibold text-foreground">{p.noTitle}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{p.no}</p>
        </section>

        <footer className="border-t border-border pt-4">
          <Link href="/" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-primary">{p.back}</Link>
        </footer>
      </article>
    </main>
  );
}
