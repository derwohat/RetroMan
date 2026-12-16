import test from "node:test";
import assert from "node:assert/strict";
import { buildHealth } from "./health.ts";

// The server log is not what these tests look at: keep it quiet.
function silenceLog(t) {
  t.mock.method(console, "error", () => {});
}

test("a database that answers gives 200 with the version", async () => {
  const result = await buildHealth("1.21.0", async () => [{ "?column?": 1 }]);
  assert.equal(result.httpStatus, 200);
  assert.deepEqual(result.body, { status: "ok", version: "1.21.0", db: "ok" });
});

test("a database that fails gives 503, and the version stays in the answer", async (t) => {
  silenceLog(t);
  const result = await buildHealth("1.21.0", async () => {
    throw new Error("connect ECONNREFUSED 10.0.0.5:5432");
  });
  assert.equal(result.httpStatus, 503);
  assert.deepEqual(result.body, { status: "error", version: "1.21.0", db: "error" });
});

test("the reason of a failure never reaches the caller", async (t) => {
  silenceLog(t);
  const result = await buildHealth("1.21.0", async () => {
    throw new Error("password authentication failed for user retroman at 10.0.0.5");
  });
  const text = JSON.stringify(result.body);
  assert.ok(!text.includes("password"), "the answer must not carry the error text");
  assert.ok(!text.includes("10.0.0.5"), "the answer must not carry an address");
  assert.deepEqual(Object.keys(result.body).sort(), ["db", "status", "version"]);
});

test("a database that never answers counts as down once the limit is over", async (t) => {
  silenceLog(t);
  const started = Date.now();
  const result = await buildHealth("1.21.0", () => new Promise(() => {}), 40);
  assert.equal(result.httpStatus, 503);
  assert.equal(result.body.db, "error");
  assert.ok(Date.now() - started < 1000, "must give up at the limit, not wait for the database");
});

test("a quick answer leaves no timer behind that could keep the process alive", async () => {
  const timers = () => process.getActiveResourcesInfo().filter((resource) => resource === "Timeout").length;
  const before = timers();
  await buildHealth("1.21.0", async () => 1, 5000);
  assert.equal(timers(), before, "the limit timer must be cleared once the probe has answered");
});
