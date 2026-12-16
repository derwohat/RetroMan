/**
 * Security: keeps the server's idle window in step with what a person really
 * does in the page.
 *
 * The server only sees requests. Someone typing a long note or reading a page
 * sends none, so without this the server could end a session the browser
 * still counts as in use, and the next save would land on the sign-in page
 * with the typed text gone. Until 1.22.1 the update check covered that by
 * accident: it asked a guarded route every five minutes, which also kept a
 * forgotten tab alive forever. Now the update check asks the public health
 * endpoint, and only real input (AppShell's event list) renews the session.
 *
 * At most one signal per interval, and never two at once. The inactivity
 * timer only fires after minutes without input, so no signal can be in flight
 * when it signs out.
 */

/** Far below the shortest idle limit an admin can set (5 minutes). */
export const ACTIVITY_SIGNAL_INTERVAL_MS = 60_000;

/**
 * Auth.js's own session endpoint: reading it runs the jwt callback, which
 * moves lastSeen to now, and re-issues the cookie for one idle window. It is
 * public in proxy.ts, so the proxy itself adds no second cookie to the answer.
 */
export const ACTIVITY_SIGNAL_ENDPOINT = "/api/auth/session";

/** A signal that hangs must not block the next one for the life of the tab. */
export const ACTIVITY_SIGNAL_TIMEOUT_MS = 10_000;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ActivitySignalOptions {
  fetchFn?: FetchLike;
  now?: () => number;
  intervalMs?: number;
}

/**
 * Returns the function to call on every input event. The page load was itself
 * a request that renewed the session, so the first interval starts now.
 */
export function createActivitySignal(options: ActivitySignalOptions = {}): () => void {
  // Resolved at call time, so the fetch wrapper of SessionExpiryGuard is used.
  const fetchFn: FetchLike = options.fetchFn ?? ((input, init) => fetch(input, init));
  const now = options.now ?? Date.now;
  const intervalMs = options.intervalMs ?? ACTIVITY_SIGNAL_INTERVAL_MS;
  let last = now();
  let inFlight = false;

  return function signalActivity(): void {
    const current = now();
    if (inFlight || current - last < intervalMs) return;
    last = current;
    inFlight = true;
    fetchFn(ACTIVITY_SIGNAL_ENDPOINT, {
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.timeout(ACTIVITY_SIGNAL_TIMEOUT_MS),
    })
      .then((res) => {
        // Only the cookie in the answer matters; the body is not needed.
        void res.body?.cancel();
      })
      .catch((error: unknown) => {
        // Offline or timed out: the next input tries again, and the
        // inactivity timer is not affected. Anything else is a bug worth seeing.
        const expected =
          error instanceof TypeError ||
          (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError"));
        if (!expected) console.warn("[session] activity signal failed:", error);
      })
      .finally(() => {
        inFlight = false;
      });
  };
}
