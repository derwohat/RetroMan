// The version check must give up on a request that never answers, or one
// hanging request silences the "new version" card for the life of the tab
// (Codebook product-standards.md, Ergänzung "Prüfung mit Zeitlimit").
//
//   node --test src/lib/version/liveVersion.test.mjs
//
// This checks the logic. The hang itself only shows in a real browser against
// a server that does not answer; that was not run here.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fetchLiveVersion, VERSION_ENDPOINT, VERSION_FETCH_TIMEOUT_MS } from "./liveVersion.ts";

/** A fetch that never answers, the way a connection into a gone container behaves. */
function hangingFetch(calls) {
  return (_url, init) => {
    calls.push(init);
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal.reason));
    });
  };
}

function answering(status, body) {
  return async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

test("the time limit is 10 seconds", () => {
  assert.equal(VERSION_FETCH_TIMEOUT_MS, 10_000);
});

test("every request carries an abort signal", async () => {
  const calls = [];
  const urls = [];
  await fetchLiveVersion(async (url, init) => {
    urls.push(url);
    calls.push(init);
    return new Response(JSON.stringify({ version: "1.21.0" }));
  });
  assert.ok(calls[0]?.signal instanceof AbortSignal);
  assert.equal(calls[0]?.cache, "no-store");
  assert.deepEqual(urls, ["/api/health"]);
});

// A guarded route would count every check as activity: an open tab then never
// runs out on the server, and a check next to the inactivity sign-out hands
// the cleared cookie back (found by the E2E run of 16.12.2026).
test("the check asks the public health endpoint, which reads no session", () => {
  assert.equal(VERSION_ENDPOINT, "/api/health");
  const proxy = readFileSync(new URL("../../proxy.ts", import.meta.url), "utf8");
  const publicPaths = proxy.slice(proxy.indexOf("const PUBLIC_PATHS = ["), proxy.indexOf("];", proxy.indexOf("const PUBLIC_PATHS = [")));
  assert.match(publicPaths, /"\/api\/health",/);
  const route = readFileSync(new URL("../../app/api/health/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(route, /auth\(|getServerSession|lib\/auth/, "the health route must not read the session");
});

test("a request that never answers ends with null once the limit is reached", async () => {
  const calls = [];
  const started = Date.now();
  const result = await fetchLiveVersion(hangingFetch(calls), 50);
  assert.equal(result, null);
  assert.equal(calls.length, 1);
  assert.ok(Date.now() - started < 5_000, "the call should end shortly after the limit");
});

test("reads the version from an ok answer", async () => {
  assert.equal(await fetchLiveVersion(answering(200, { version: "1.22.0" })), "1.22.0");
});

test("a failed answer or one without a version gives null, not a guess", async () => {
  assert.equal(await fetchLiveVersion(answering(503, { version: "1.22.0" })), null);
  assert.equal(await fetchLiveVersion(answering(200, {})), null);
  assert.equal(await fetchLiveVersion(answering(200, { version: 7 })), null);
});

test("a network error gives null", async () => {
  const offline = async () => {
    throw new TypeError("fetch failed");
  };
  assert.equal(await fetchLiveVersion(offline), null);
});
