/**
 * Content-Security-Policy and HSTS for every response (1.13).
 *
 * Decided with the user on 30.11.2026:
 * - Scripts are strict: only the ones carrying this request's nonce, and
 *   whatever those load ('strict-dynamic'). This is the protection that
 *   matters — it stops injected script from running.
 * - Styles allow inline: React and Next set style attributes (24 places) that a
 *   nonce cannot cover, and the risk in styles is small next to script.
 * - Images may come from any https address: covers are stored as the original
 *   address and the browser loads them straight from the third-party host, and
 *   the item form takes an address the user types. A fixed list would break
 *   stored covers and bring a list to maintain with every new source.
 * - No `upgrade-insecure-requests`: since 1.2 the app is reachable on the
 *   internal http address as well, and that directive would make the browser
 *   turn every request there into https, which does not exist.
 */

/** HSTS lifetime in seconds: one year. No subdomains, no preload — see hstsHeaderFor. */
const HSTS_MAX_AGE_SECONDS = 31_536_000;

const NONCE_BYTES = 16;

/** A fresh, unguessable value for one request; base64 so it is safe inside a header. */
export function generateNonce(): string {
  const bytes = new Uint8Array(NONCE_BYTES);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/**
 * The policy for one request. `isDev` adds 'unsafe-eval' only for `next dev`:
 * React uses eval there to rebuild server stack traces in the browser, and a
 * production build needs none.
 */
export function buildContentSecurityPolicy(nonce: string, isDev: boolean): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    // The barcode scanner shows the camera stream in a <video>; blob: covers it.
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return directives.join("; ");
}

/**
 * The Strict-Transport-Security header for a request, or null when it must not
 * be sent. HSTS tells the browser never to use plain http for this name again,
 * so it must come only from an encrypted connection: on the internal http
 * address it would be ignored at best and lock people out at worst.
 *
 * `forwardedProto` is the X-Forwarded-Proto the reverse proxy in front sets.
 * A client cannot gain anything by faking it: browsers ignore HSTS received
 * over http, so a forged value on a plain connection changes nothing.
 */
export function hstsHeaderFor(forwardedProto: string | null): string | null {
  const first = forwardedProto?.split(",")[0]?.trim().toLowerCase();
  return first === "https" ? `max-age=${HSTS_MAX_AGE_SECONDS}` : null;
}
