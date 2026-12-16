/**
 * Asks the server which version it runs, for the "new version available" card.
 *
 * Codebook product-standards.md, "Versions-Mismatch-Banner", Ergänzung
 * "Prüfung mit Zeitlimit": the check lets only one request run at a time. A
 * fetch has no time limit of its own, and during a redeploy the old container
 * goes away before the new one answers — a request on that connection can stay
 * open for minutes. Without a limit, that one hanging request keeps the guard
 * closed for the life of the tab, and the card never appears: exactly when it
 * should. The signal covers reading the body too, not only the headers.
 *
 * It asks /api/health, which answers without a session (PUBLIC_PATHS in
 * proxy.ts). Until 1.22.1 it asked /api/changelog, a guarded route: every
 * check every five minutes counted as activity and renewed the session, so an
 * open tab never ran out on the server, and a check landing next to the
 * inactivity sign-out could hand the cleared cookie straight back.
 */

/** The public endpoint that reports the running version (lib/health/health.ts). */
export const VERSION_ENDPOINT = "/api/health";

/** Far above a normal answer (milliseconds), far below the check interval. */
export const VERSION_FETCH_TIMEOUT_MS = 10_000;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * The version the server reports, or null when it could not be read: not ok,
 * no version in the answer, a network error or the time limit. The caller
 * keeps its state then and tries again on the next tick or focus.
 */
export async function fetchLiveVersion(
  fetchFn: FetchLike = fetch,
  timeoutMs: number = VERSION_FETCH_TIMEOUT_MS,
): Promise<string | null> {
  try {
    const res = await fetchFn(VERSION_ENDPOINT, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (typeof data !== "object" || data === null) return null;
    const version = (data as { version?: unknown }).version;
    return typeof version === "string" && version !== "" ? version : null;
  } catch (error: unknown) {
    // Offline, mid-redeploy or timed out: not worth a console entry every
    // five minutes, and the card simply stays as it is. Anything else is a
    // bug worth seeing.
    const expected =
      error instanceof TypeError ||
      (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) ||
      error instanceof SyntaxError;
    if (!expected) console.warn("[version-check] unexpected error:", error);
    return null;
  }
}
