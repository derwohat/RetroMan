"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeReturnTarget } from "@/components/SessionExpiryGuard";
import { AuthCard, AuthHeader } from "@/components/auth/AuthHeader";
import Link from "next/link";
import { useStandaloneTranslations } from "@/hooks/useStandaloneTranslations";
import { SessionExpiredNotice } from "@/components/auth/SessionExpiredNotice";

export default function LoginForm({
  canResetPassword = false,
  passwordWasReset = false,
}: {
  canResetPassword?: boolean;
  passwordWasReset?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useStandaloneTranslations();
  // Only on a real expiry, never on the first visit to a bookmark.
  const sessionExpired = params.get("abgelaufen") === "1";
  // After the owner deleted the account: the period in which signing in again
  // takes the deletion back is worth one sentence.
  const accountDeleted = params.get("geloescht") === "1";
  const returnTo = safeReturnTarget(params.get("redirect"));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      username,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      // next-auth returns the CredentialsSignin subclass's code on the result
      // itself. Reading it out of result.url — as this did until now — never
      // worked: the callback answers 200 without a Location header, so every
      // rejection showed the generic wrong-password text, including the
      // rate-limit message added in v0.8.2.
      const code = result.code;
      if (code === "RateLimited") setError(t.auth.tooManyAttempts);
      else if (code === "AccountLocked") setError(t.auth.accountLocked);
      else setError(t.auth.invalidCredentials);
      return;
    }

    router.push(returnTo);
    router.refresh();
  }

  return (
    <div className="min-h-viewport flex items-center justify-center bg-background grid-bg px-4 py-6">
      <AuthCard>
        <AuthHeader slogan={t.auth.slogan} />

        {passwordWasReset && (
          <p className="text-xs text-primary-text-strong text-center" role="status">
            {t.auth.passwordWasReset}
          </p>
        )}

        {/* Not an error: nothing went wrong, the session simply ran out. Hidden
            once a sign-in attempt fails, so only one message speaks at a time. */}
        {sessionExpired && !error && <SessionExpiredNotice message={t.auth.sessionExpired} />}

        {accountDeleted && (
          <p className="text-xs text-status-warn-text text-center" role="status">
            {t.auth.accountDeleted}
          </p>
        )}

        {/* Same build in every Man-Suite app (Codebook "Die Anmeldekarte sitzt
            mittig", Harmonisierung 21.12.2026): heading, two fields with plain
            labels, the button, the error under it, then a fixed row for
            "Passwort vergessen?". */}
        <h2 className="font-heading text-sm font-semibold text-foreground">{t.auth.signIn}</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="username" className="block text-sm font-medium text-foreground">{t.auth.username}</label>
            <input
              id="username" type="text" required autoComplete="username"
              autoCapitalize="none" autoCorrect="off" spellCheck={false}
              value={username} onChange={(e) => setUsername(e.target.value)}
              className="retro-field w-full rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium text-foreground">{t.auth.password}</label>
            <input
              id="password" type="password" required autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="retro-field w-full rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider transition hover:opacity-90 disabled:opacity-50 neon-border"
          >
            {loading ? t.auth.signingIn : t.auth.signIn}
          </button>

          {error && <p role="alert" className="text-xs text-destructive-text">{error}</p>}

          {/* A fixed row: without a reset route it stays empty, so the card does
              not change height from one install to the next. */}
          <div className="min-h-5 text-center">
            {canResetPassword && (
              <Link href="/forgot-password" className="auth-secondary-link text-xs">
                {t.auth.forgotPassword}
              </Link>
            )}
          </div>
        </form>

        {/* Readable before signing in: what is stored about whoever is invited. */}
        <div className="text-center">
          <Link href="/privacy" className="auth-secondary-link text-xs">
            {t.privacy.link}
          </Link>
        </div>
      </AuthCard>
    </div>
  );
}
