import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import type { NextAuthRequest, Session } from "next-auth";
import { auth } from "@/lib/auth/config";
import { authBypassEnabled } from "@/lib/auth/devBypass";
import { buildContentSecurityPolicy, generateNonce, hstsHeaderFor } from "@/lib/security/csp";

// /api/app-settings carries only display settings (font size, language) and is
// needed by the sign-in page itself, where nobody is signed in yet.
//
// /api/upload was in this list and nothing needed it there: uploading happens
// in the item form, behind the sign-in. It let anyone who could reach the
// address write and delete files, and because these were prefix matches it
// opened /api/uploads/<name> for reading along with it - a route nobody had
// listed.
// /forgot-password and /reset-password belong here and never were: whoever
// needs them has no session by definition, so the guard below sent them to
// the sign-in page and the whole flow was unreachable from a browser — found
// on 04.11.2026 while the invitation link was being tested, which lands on
// /reset-password and did the same. The APIs behind them were public all
// along (through /api/auth), which is why the flow looked fine from a script
// and broken from a browser.
//
// They do not need a session, but they are not unguarded: the request limit
// in both routes and the single-use, hashed, expiring token are what protect
// them. /change-password and /verify-mfa stay OUT of this list on purpose —
// they are reached with a session, only one that is not finished yet.
//
// /privacy is the plain-language explanation of what is stored, meant for
// whoever was invited and has not signed in yet. It is static text and reads
// nothing from the database.
//
// /api/health answers one thing to anyone, signed in or not: which version is
// running and whether the database answers. Monitoring, the Docker host and the
// dashboard that compares the running version with the newest release read it,
// and none of them has a session. Nothing else leaves it, and an error detail
// stays in the server log (lib/health/health.ts).
const PUBLIC_PATHS = [
  "/login",
  "/privacy",
  "/setup",
  "/forgot-password",
  "/reset-password",
  "/api/auth",
  "/api/setup",
  "/api/app-settings",
  "/api/health",
];
const MFA_PATHS   = ["/verify-mfa", "/api/auth/mfa/verify"];

/**
 * A bare prefix match lets one entry open paths nobody wrote down: "/api/upload"
 * also matches "/api/uploads/<name>". Comparing on segment boundaries keeps an
 * entry to the route it names and the routes below it.
 */
function matches(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** A request for data, not for a page — it must not be answered with HTML. */
function wantsData(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

/**
 * Where to send someone who is not signed in. Data calls get a status they
 * can act on; pages get the sign-in form, carrying the path back with them.
 */
function refuse(req: NextRequest, target: string): NextResponse {
  const { nextUrl } = req;
  if (wantsData(nextUrl.pathname)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(target, nextUrl);
  if (target === "/login") {
    url.searchParams.set("redirect", nextUrl.pathname + nextUrl.search);
  }
  return NextResponse.redirect(url);
}

/**
 * Let a request through, carrying a fresh nonce and the Content-Security-Policy
 * built around it.
 *
 * The policy goes on the *request* as well as the response: Next.js reads the
 * nonce from the request's CSP header while it renders and puts it on its own
 * scripts. `x-nonce` is for the root layout, which has one inline script of its
 * own. Both are set here every time, so a value a client sent itself is
 * replaced, never trusted.
 */
function pass(req: NextRequest): NextResponse {
  const nonce = generateNonce();
  const policy = buildContentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

/**
 * The checks for a guarded path, given the session the request carries.
 */
function admit(req: NextRequest, session: Session | null): NextResponse {
  const { nextUrl } = req;
  const isMfaPath = matches(nextUrl.pathname, MFA_PATHS);

  if (!session?.user) {
    return refuse(req, "/login");
  }
  // User logged in but TOTP not yet verified
  if (session.user.mfaPending && !isMfaPath) {
    return refuse(req, "/verify-mfa");
  }
  if (session.user.mustChangePassword && !nextUrl.pathname.startsWith("/change-password") && !isMfaPath) {
    return refuse(req, "/change-password");
  }
  // Admin-only pages — redirect non-admins to dashboard.
  //
  // Compared on segment boundaries like the lists above, for the same reason
  // read from the other side: a bare prefix also catches paths nobody meant,
  // and a restriction list that overreaches locks people out of a route that
  // was never administrative. /administration would have been an example.
  if (matches(nextUrl.pathname, ["/admin"]) && session.user.role !== "ADMIN") {
    // Signed in but not permitted is a 403, not an expired session — the
    // guard in the browser must not send anyone to the sign-in page for it.
    if (wantsData(nextUrl.pathname)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/dashboard", nextUrl));
  }

  return pass(req);
}

/**
 * The callback Auth.js's proxy wrapper takes. The event as second parameter is
 * what makes `auth(...)` pick its proxy form over the route-handler form.
 */
type ProxyCheck = (signedIn: NextAuthRequest, event: NextFetchEvent) => NextResponse;

async function guard(req: NextRequest, event: NextFetchEvent): Promise<Response> {
  if (authBypassEnabled()) return pass(req);

  // Public paths read no session and so re-issue no cookie. That keeps
  // /api/auth/* out of it on purpose: signing in sets the cookie and signing
  // out clears it, and a refreshed copy from here in the same answer would
  // compete with that — a cleared cookie could come straight back.
  if (matches(req.nextUrl.pathname, PUBLIC_PATHS)) return pass(req);

  // The checks run inside Auth.js's request wrapper rather than after a bare
  // `auth()` (Codebook docs/security.md, "Sitzungsdauer", Ergänzung
  // 17.11.2026). Reading the session also moves its idle deadline and
  // re-issues the cookie, but a bare `auth()` drops that cookie: the touch then
  // only reached the browser when it happened to ask /api/auth/session, and
  // someone working through page loads and API calls alone ran into the idle
  // limit while busy. The wrapper adds the fresh cookie to every guarded answer.
  //
  // Only the session is taken from the wrapper. The request it hands over is a
  // copy moved onto the NEXTAUTH_URL address, and a redirect built from that
  // copy would send someone who came in over the other way in (the plain port
  // beside the proxy, see cookieBinding.ts) to the configured name instead.
  const check: ProxyCheck = (signedIn) => admit(req, signedIn.auth);
  // The config is lazy (NextAuth(async (req) => …) in lib/auth/config.ts), and
  // then auth(fn) resolves to the wrapper instead of returning it — its types
  // say otherwise, next-auth covers the spot with @ts-expect-error. Calling the
  // result directly threw "is not a function" on every signed-in page of
  // 1.22.0 (found by the start probe of the published image, not by tsc or the
  // build). Awaiting first is right for both shapes.
  const wrapped = await auth(check);
  const response = await wrapped(req, event);
  // The wrapper always answers; should it ever not, refusing is the safe way
  // to fail, never letting the request through unchecked.
  return response ?? refuse(req, "/login");
}

/**
 * HSTS goes on every answer, redirects and errors included, but only when the
 * request came in encrypted (see hstsHeaderFor).
 */
export async function proxy(req: NextRequest, event: NextFetchEvent): Promise<Response> {
  const response = await guard(req, event);
  const hsts = hstsHeaderFor(req.headers.get("x-forwarded-proto"));
  if (hsts) response.headers.set("Strict-Transport-Security", hsts);
  return response;
}

export const config = {
  // Home-screen icons and the manifest must answer without a session: the
  // phone fetches them as ordinary requests, and anything behind the login
  // returns the sign-in page instead — which is exactly why an app added to
  // the home screen ends up showing a screenshot of the login form.
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|apple-icon\\.png|icon\\.png|icon-32\\.png|icon-192\\.png|icon-512\\.png|icon-maskable-512\\.png|logo\\.png).*)",
  ],
};
