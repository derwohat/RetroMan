// Codebook docs/security.md, "Sitzungsdauer", Ergänzung 17.11.2026, rule 3:
// read the cookie lifetime from an ordinary signed-in request made after the
// touch interval, not from the sign-in answer.
//
// config.ts and proxy.ts cannot be loaded here (path aliases, Next runtime),
// so this file checks two things separately: Auth.js itself — the very
// session action the proxy wrapper runs on every guarded request — and the
// source lines that wire RetroMan to it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Auth } from "@auth/core";
import { decode, encode } from "@auth/core/jwt";

const SECRET = "session-cookie-test-secret-0123456789";
const COOKIE = "authjs.session-token";
const IDLE_SECONDS = 30 * 60;
const TOUCH_GAP_SECONDS = 10 * 60;
const TOLERANCE_SECONDS = 5;

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

function configWith(jwtCallback) {
  return {
    secret: [SECRET],
    trustHost: true,
    providers: [],
    basePath: "/api/auth",
    session: { strategy: "jwt", maxAge: IDLE_SECONDS },
    callbacks: { jwt: jwtCallback },
  };
}

async function sessionRequest(lastSeen) {
  const token = await encode({
    token: { sub: "u1", id: "u1", lastSeen, sessionStart: lastSeen - 3600 },
    secret: SECRET,
    salt: COOKIE,
    maxAge: IDLE_SECONDS,
  });
  return new Request("http://localhost:7002/api/auth/session", {
    headers: { cookie: `${COOKIE}=${token}` },
  });
}

function sessionCookieOf(response) {
  const cookie = response.headers.getSetCookie().find((c) => c.startsWith(`${COOKIE}=`));
  assert.ok(cookie, "the answer must re-issue the session cookie");
  return cookie;
}

test("a touch after the interval re-issues cookie and token for one idle window", async () => {
  const before = nowSeconds();
  const response = await Auth(
    await sessionRequest(before - TOUCH_GAP_SECONDS),
    configWith(async ({ token }) => {
      token.lastSeen = nowSeconds();
      return token;
    }),
  );
  const cookie = sessionCookieOf(response);

  const expires = /Expires=([^;]+)/.exec(cookie)?.[1];
  assert.ok(expires, "the cookie must carry an expiry, not live for the browser session only");
  const cookieLeft = Math.round((Date.parse(expires) - before * 1000) / 1000);
  assert.ok(
    Math.abs(cookieLeft - IDLE_SECONDS) <= TOLERANCE_SECONDS,
    `cookie should run ${IDLE_SECONDS}s from the touch, runs ${cookieLeft}s`,
  );

  const value = cookie.split(";")[0].slice(COOKIE.length + 1);
  const token = await decode({ token: value, secret: SECRET, salt: COOKIE });
  assert.ok(Math.abs(token.exp - before - IDLE_SECONDS) <= TOLERANCE_SECONDS, "token expiry follows the idle window");
  assert.ok(token.lastSeen >= before, "the touch moved lastSeen into the re-issued token");
});

test("a session the jwt callback refuses has its cookie cleared", async () => {
  const response = await Auth(await sessionRequest(nowSeconds() - TOUCH_GAP_SECONDS), configWith(async () => null));
  const cookie = sessionCookieOf(response);
  const expires = /Expires=([^;]+)/.exec(cookie)?.[1];
  const maxAge = /Max-Age=(-?\d+)/.exec(cookie)?.[1];
  const cleared = (maxAge !== undefined && Number(maxAge) <= 0) || (expires !== undefined && Date.parse(expires) <= Date.now());
  assert.ok(cleared, `cookie should be cleared, got: ${cookie}`);
});

const config = readFileSync(new URL("./config.ts", import.meta.url), "utf8");
const proxy = readFileSync(new URL("../../proxy.ts", import.meta.url), "utf8");

test("cookie and token lifetime is the configured idle window, read per request", () => {
  assert.match(config, /maxAge:\s*limits\.idleSeconds/);
  assert.doesNotMatch(config, /maxAge:\s*168\s*\*\s*3600/, "the fixed 168 hours must not come back");
  assert.match(config, /const limits = await getSessionLimits\(\);/);
  assert.match(config, /const \{ idleSeconds, absoluteSeconds \} = limits;/, "the jwt callback checks against the same values");
});

test("guarded requests go through the Auth.js wrapper, which passes the fresh cookie on", () => {
  // With the lazy config, auth(fn) resolves to the wrapper: it must be awaited
  // before it is called. Calling it at once broke every signed-in page of
  // 1.22.0. The behaviour itself is run in proxy.test.mjs; this pins the form.
  assert.match(proxy, /const wrapped = await auth\(check\);\s*(?:\/\/[^\n]*\n\s*)*const response = await wrapped\(req, event\);/);
  assert.doesNotMatch(proxy, /auth\(check\)\(/, "auth(check) is a promise here, calling it throws");
  assert.doesNotMatch(proxy, /await auth\(\)/, "a bare auth() drops the re-issued cookie");
});

test("public paths, /api/auth among them, return before any session is read", () => {
  const guardBody = proxy.slice(proxy.indexOf("async function guard("));
  const publicReturn = guardBody.indexOf("if (matches(req.nextUrl.pathname, PUBLIC_PATHS)) return pass(req);");
  const wrapper = guardBody.indexOf("auth(check)");
  assert.ok(publicReturn > 0 && wrapper > publicReturn, "public paths must short-circuit before the wrapper");
  assert.match(proxy, /"\/api\/auth",/);
});

test("answers are built from the request as it arrived, not the wrapper's re-based copy", () => {
  assert.match(proxy, /const check: ProxyCheck = \(signedIn\) => admit\(req, signedIn\.auth\);/);
});

// The browser's inactivity timer (AppShell) closes the page of someone who
// walked away. Until 1.22.1 it used a fixed 30 minutes and ignored the
// admin's setting, and it landed on the sign-in page without saying why.
const shell = readFileSync(new URL("../../components/layout/AppShell.tsx", import.meta.url), "utf8");
const appLayout = readFileSync(new URL("../../app/(app)/layout.tsx", import.meta.url), "utf8");
const guard = readFileSync(new URL("../../components/SessionExpiryGuard.tsx", import.meta.url), "utf8");

test("the browser timer follows the configured idle window, read on the server", () => {
  assert.match(appLayout, /const \{ idleSeconds \} = await getSessionLimits\(\);/);
  assert.match(appLayout, /<AppShell role=\{role\} idleSeconds=\{idleSeconds\}>/);
  assert.match(shell, /setTimeout\(endSession, idleSeconds \* 1000\)/);
  assert.match(shell, /\}, \[idleSeconds\]\);/, "a changed value must restart the timer");
  assert.doesNotMatch(shell, /30 \* 60 \* 1000|IDLE_TIMEOUT_MS/, "the fixed 30 minutes must not come back");
});

test("the timer ends on the same sign-in page as an expired request, with the notice", () => {
  assert.match(guard, /export function expiredLoginTarget\(back: string\): string/);
  assert.match(guard, /abgelaufen: "1", redirect: safeReturnTarget\(back\)/);
  assert.match(guard, /window\.location\.replace\(expiredLoginTarget\(back\)\);/);
  assert.match(shell, /signOut\(\{ redirectTo: target \}\)/);
  assert.match(shell, /expiredLoginTarget\(window\.location\.pathname \+ window\.location\.search\)/);
  assert.doesNotMatch(shell, /callbackUrl: "\/login"/, "a bare /login hides why the session ended");
  // A failed sign-out must neither vanish nor leave the page open.
  assert.match(shell, /\.catch\(\(error: unknown\) => \{[\s\S]*?console\.error\([\s\S]*?window\.location\.replace\(target\);/);
});
