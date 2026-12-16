// Runs the real src/proxy.ts against the real next-auth with a lazy config —
// the shape that broke 1.22.0: auth(fn) then resolves to the wrapper instead of
// returning it, so `auth(check)(req, event)` threw "is not a function" on every
// signed-in page. Type check, build and CI were green; only the start probe of
// the published image found it. This test would have.
// Run with: node --test src/lib/auth/proxy.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./testing/resolveHook.mjs", import.meta.url);

const { proxy } = await import("../../proxy.ts");
const { NextRequest } = await import("next/server");
const { encode } = await import("@auth/core/jwt");
const { TEST_SECRET, TEST_IDLE_SECONDS } = await import("./testing/authConfig.mjs");

const COOKIE = "authjs.session-token";
const event = { waitUntil() {} };

async function sessionCookie(claims = {}) {
  const now = Math.floor(Date.now() / 1000);
  const token = await encode({
    salt: COOKIE,
    secret: TEST_SECRET,
    maxAge: TEST_IDLE_SECONDS,
    token: { sub: "user-1", name: "Test", email: "test@example.invalid", role: "USER", iat: now, ...claims },
  });
  return `${COOKIE}=${token}`;
}

function request(path, cookie) {
  return new NextRequest(`http://localhost:7007${path}`, { headers: cookie ? { cookie } : {} });
}

test("without a session a signed-in page redirects to the login, it does not throw", async () => {
  const res = await proxy(request("/dashboard"), event);
  assert.ok([302, 307].includes(res.status), `status ${res.status}`);
  assert.match(res.headers.get("location") ?? "", /\/login/);
});

test("with a session the page goes through and the cookie is renewed for the idle window", async () => {
  const res = await proxy(request("/dashboard", await sessionCookie()), event);
  assert.equal(res.headers.get("x-middleware-next"), "1", `status ${res.status}, location ${res.headers.get("location")}`);
  const renewed = res.headers.getSetCookie().find((c) => c.startsWith(`${COOKIE}=`));
  assert.ok(renewed, "no renewed session cookie on the response");
  const expires = new Date(/Expires=([^;]+)/i.exec(renewed)[1]).getTime();
  const minutes = (expires - Date.now()) / 60000;
  assert.ok(Math.abs(minutes - TEST_IDLE_SECONDS / 60) < 2, `cookie lives ${minutes.toFixed(1)} min`);
});

test("a signed-in user without the admin role is kept out of /admin", async () => {
  const res = await proxy(request("/admin/users", await sessionCookie()), event);
  assert.notEqual(res.headers.get("x-middleware-next"), "1");
});

test("public paths pass without a session", async () => {
  const res = await proxy(request("/login"), event);
  assert.equal(res.headers.get("x-middleware-next"), "1", `status ${res.status}`);
});
