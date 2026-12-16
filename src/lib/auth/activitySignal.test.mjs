// The activity signal keeps the server's idle window in step with real input
// in the page, at most once per interval. Found necessary on 16.12.2026: the
// update check used to renew the session every five minutes by accident.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  ACTIVITY_SIGNAL_ENDPOINT,
  ACTIVITY_SIGNAL_INTERVAL_MS,
  createActivitySignal,
} from "./activitySignal.ts";

function harness({ fail } = {}) {
  let clock = 1_000_000;
  const calls = [];
  const pending = [];
  const fetchFn = (url, init) => {
    calls.push({ url, init });
    return new Promise((resolve, reject) => {
      pending.push(() => (fail ? reject(fail) : resolve(new Response("{}"))));
    });
  };
  const signal = createActivitySignal({ fetchFn, now: () => clock });
  return {
    signal,
    calls,
    advance: (ms) => { clock += ms; },
    settle: async () => {
      while (pending.length) pending.shift()();
      await new Promise((r) => setTimeout(r, 0));
    },
  };
}

test("input right after the page load sends nothing: the load itself renewed the session", () => {
  const h = harness();
  h.signal();
  h.advance(ACTIVITY_SIGNAL_INTERVAL_MS - 1);
  h.signal();
  assert.equal(h.calls.length, 0);
});

test("input after the interval sends one signal to the session endpoint", async () => {
  const h = harness();
  h.advance(ACTIVITY_SIGNAL_INTERVAL_MS);
  h.signal();
  h.signal();
  assert.equal(h.calls.length, 1, "a burst of mouse moves is one signal");
  assert.equal(h.calls[0].url, "/api/auth/session");
  assert.equal(h.calls[0].init.cache, "no-store");
  assert.ok(h.calls[0].init.signal instanceof AbortSignal, "a hanging signal must end");
  await h.settle();
});

test("never two at once, and the next only after another interval", async () => {
  const h = harness();
  h.advance(ACTIVITY_SIGNAL_INTERVAL_MS);
  h.signal();
  h.advance(ACTIVITY_SIGNAL_INTERVAL_MS * 3);
  h.signal();
  assert.equal(h.calls.length, 1, "the first one is still in flight");
  await h.settle();
  h.signal();
  assert.equal(h.calls.length, 2, "it was answered and an interval has passed since it started");
  await h.settle();
  h.advance(ACTIVITY_SIGNAL_INTERVAL_MS - 1);
  h.signal();
  assert.equal(h.calls.length, 2);
});

test("a network error neither throws nor blocks the next signal", async () => {
  const h = harness({ fail: new TypeError("fetch failed") });
  h.advance(ACTIVITY_SIGNAL_INTERVAL_MS);
  h.signal();
  await h.settle();
  h.advance(ACTIVITY_SIGNAL_INTERVAL_MS);
  h.signal();
  assert.equal(h.calls.length, 2);
  await h.settle();
});

test("the interval is far below the shortest idle limit an admin can set", () => {
  const limits = readFileSync(new URL("./sessionLimits.ts", import.meta.url), "utf8");
  const idleMinMinutes = Number(limits.match(/export const IDLE_MIN = (\d+);/)?.[1]);
  assert.ok(idleMinMinutes > 0, "IDLE_MIN not found");
  assert.ok(ACTIVITY_SIGNAL_INTERVAL_MS * 3 <= idleMinMinutes * 60_000);
});

test("the endpoint is public in the proxy, so the proxy adds no cookie of its own", () => {
  assert.equal(ACTIVITY_SIGNAL_ENDPOINT, "/api/auth/session");
  const proxy = readFileSync(new URL("../../proxy.ts", import.meta.url), "utf8");
  assert.match(proxy, /const PUBLIC_PATHS = \[[^\]]*"\/api\/auth",/);
});

test("AppShell sends the signal from the same input events that restart its timer", () => {
  const shell = readFileSync(new URL("../../components/layout/AppShell.tsx", import.meta.url), "utf8");
  assert.match(shell, /const signalActivity = createActivitySignal\(\);/);
  assert.match(shell, /function onActivity\(\) \{\s*reset\(\);\s*signalActivity\(\);\s*\}/);
  assert.match(shell, /window\.addEventListener\(e, onActivity, \{ passive: true \}\)/);
  assert.match(shell, /window\.removeEventListener\(e, onActivity\)/);
});
