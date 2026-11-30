import test from "node:test";
import assert from "node:assert/strict";
import { buildContentSecurityPolicy, generateNonce, hstsHeaderFor } from "./csp.ts";

const directive = (policy, name) => policy.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

test("every nonce is different and header-safe", () => {
  const a = generateNonce();
  const b = generateNonce();
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9+/]{22}==$/);
});

test("scripts need this request's nonce and never allow inline or eval in production", () => {
  const script = directive(buildContentSecurityPolicy("N0nce", false), "script-src");
  assert.match(script, /'nonce-N0nce'/);
  assert.match(script, /'strict-dynamic'/);
  assert.doesNotMatch(script, /unsafe-inline|unsafe-eval/);
});

test("only the dev server may use eval", () => {
  assert.match(directive(buildContentSecurityPolicy("n", true), "script-src"), /'unsafe-eval'/);
  assert.doesNotMatch(buildContentSecurityPolicy("n", false), /unsafe-eval/);
});

test("images may come from any https address, nothing else external", () => {
  const policy = buildContentSecurityPolicy("n", false);
  assert.equal(directive(policy, "img-src"), "img-src 'self' blob: data: https:");
  for (const name of ["default-src", "connect-src", "font-src"]) {
    assert.doesNotMatch(directive(policy, name), /https?:/, name);
  }
});

test("the app is not framed, forms and base stay local, no plugins", () => {
  const policy = buildContentSecurityPolicy("n", false);
  for (const d of ["frame-ancestors 'none'", "form-action 'self'", "base-uri 'self'", "object-src 'none'"]) {
    assert.ok(policy.split("; ").includes(d), d);
  }
});

test("the policy never forces https, the internal http address must keep working", () => {
  assert.doesNotMatch(buildContentSecurityPolicy("n", false), /upgrade-insecure-requests/);
});

test("HSTS only for an encrypted request, from the first forwarded value", () => {
  assert.equal(hstsHeaderFor("https"), "max-age=31536000");
  assert.equal(hstsHeaderFor("HTTPS"), "max-age=31536000");
  assert.equal(hstsHeaderFor("https, http"), "max-age=31536000");
  assert.equal(hstsHeaderFor("http"), null);
  assert.equal(hstsHeaderFor("http, https"), null);
  assert.equal(hstsHeaderFor(null), null);
  assert.equal(hstsHeaderFor(""), null);
});

test("HSTS stays off subdomains and the preload list", () => {
  assert.doesNotMatch(hstsHeaderFor("https"), /includeSubDomains|preload/i);
});
