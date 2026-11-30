"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AuthCard, AuthHeader } from "@/components/auth/AuthHeader";
import { useStandaloneTranslations } from "@/hooks/useStandaloneTranslations";

export default function VerifyMfaPage() {
  const { update } = useSession();
  const router = useRouter();
  const { t } = useStandaloneTranslations();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    let res: Response;
    try {
      res = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
    } catch {
      setError(t.auth.invalidCode);
      setLoading(false);
      return;
    }

    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError((d as { error?: string }).error ?? t.auth.invalidCode);
      setLoading(false);
      return;
    }

    // Hand the server's proof back; the jwt callback lifts mfaPending only if
    // it checks out. Then hard-redirect so the proxy reads the fresh cookie
    // instead of the stale client-side session.
    const { proof } = (await res.json().catch(() => ({}))) as { proof?: string };
    if (!proof) {
      setError(t.auth.invalidCode);
      setLoading(false);
      return;
    }
    await update({ mfaProof: proof });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full navigation drops the stale client session; router.push would keep it
    window.location.href = "/";
  }

  return (
    <div className="min-h-viewport flex items-center justify-center bg-background grid-bg px-4 py-6">
      <AuthCard>
        <AuthHeader slogan={t.auth.slogan} />
        <div className="flex flex-col items-center gap-3">
          <p className="text-muted-foreground text-xs text-center">
            {t.auth.mfaPrompt}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="token" className="text-xs text-muted-foreground uppercase tracking-wider">
              {t.auth.authenticatorCode}
            </label>
            <input
              id="token"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              autoComplete="one-time-code"
              value={token}
              onChange={(e) => setToken(e.target.value.replace(/\D/g, ""))}
              className="retro-field w-full rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground font-mono text-center tracking-[0.5em] placeholder:text-muted-foreground placeholder:tracking-normal focus:outline-none"
              placeholder="123456"
            />
          </div>

          {error && <p className="text-xs text-destructive-text">{error}</p>}

          <button
            type="submit"
            disabled={loading || token.length !== 6}
            className="w-full retro-btn rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground uppercase tracking-wider transition hover:opacity-90 disabled:opacity-50 neon-border"
          >
            {loading ? t.auth.verifying : t.auth.confirm}
          </button>
        </form>
      </AuthCard>
    </div>
  );
}
