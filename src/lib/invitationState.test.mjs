import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { invitationState } from "./invitationState.ts";

const NOW = new Date("2026-12-16T12:00:00Z");
const LATER = new Date("2026-12-23T12:00:00Z");
const EARLIER = new Date("2026-12-09T12:00:00Z");

function facts(overrides) {
  return {
    lastLoginAt: null,
    mustChangePassword: true,
    deletedAt: null,
    latestToken: { expiresAt: LATER, usedAt: null },
    ...overrides,
  };
}

test("a fresh, unused link is an open invitation, with its end date", () => {
  assert.deepEqual(invitationState(facts({}), NOW), { state: "open", expiresAt: LATER.toISOString() });
});

test("a link that ran out unused is expired", () => {
  assert.deepEqual(invitationState(facts({ latestToken: { expiresAt: EARLIER, usedAt: null } }), NOW), {
    state: "expired",
  });
});

test("a link withdrawn unused is undelivered — the send failed", () => {
  assert.deepEqual(invitationState(facts({ latestToken: { expiresAt: LATER, usedAt: NOW } }), NOW), {
    state: "undelivered",
  });
});

test("nothing to show once the account is in use, gone, or never had a link", () => {
  assert.equal(invitationState(facts({ lastLoginAt: EARLIER }), NOW), null, "signed in");
  assert.equal(invitationState(facts({ deletedAt: EARLIER }), NOW), null, "deleted");
  assert.equal(invitationState(facts({ mustChangePassword: false }), NOW), null, "password set through the link");
  assert.equal(invitationState(facts({ latestToken: null }), NOW), null, "created with a one-time password");
});

const route = readFileSync(new URL("../app/api/admin/users/route.ts", import.meta.url), "utf8");
const resend = readFileSync(new URL("../app/api/admin/users/[id]/invitation/route.ts", import.meta.url), "utf8");
const invitation = readFileSync(new URL("./invitation.ts", import.meta.url), "utf8");

test("the user list sends the token's dates only, never its hash", () => {
  assert.match(route, /passwordResets: \{\s*select: \{ expiresAt: true, usedAt: true \}/);
  assert.doesNotMatch(route, /tokenHash/);
});

test("creating and resending share one invitation path", () => {
  assert.match(route, /sendInvitation\(user, /);
  assert.match(resend, /sendInvitation\(user, /);
  assert.doesNotMatch(route, /createResetToken/, "the create route must not build its own link");
});

test("resend is admin only, for accounts never signed in, and rate limited per account", () => {
  assert.match(resend, /session\.user\.role !== "ADMIN"/);
  assert.match(resend, /if \(user\.lastLoginAt\)/);
  assert.match(resend, /rateLimit\(`invitation:resend:\$\{user\.id\}`/);
});

test("a failed send withdraws the link it just issued, and the old one is gone too", () => {
  // createResetToken withdraws every older link before issuing (point 5).
  assert.match(invitation, /createResetToken\(invitee\.id, INVITE_TTL_MS\)/);
  assert.match(invitation, /if \(outcome\.status !== "sent"\) \{\s*await revokeOpenTokens\(invitee\.id\);/);
});

test("the link carries the invitation flag for the landing page's own words", () => {
  assert.match(invitation, /\/reset-password\?token=\$\{encodeURIComponent\(token\)\}&einladung=1/);
});

const page = readFileSync(new URL("../app/(app)/admin/users/page.tsx", import.meta.url), "utf8");
const landingPage = readFileSync(new URL("../app/(auth)/reset-password/page.tsx", import.meta.url), "utf8");
const landingForm = readFileSync(new URL("../app/(auth)/reset-password/ResetPasswordForm.tsx", import.meta.url), "utf8");

test("the list offers 'Erneut senden' at the status, and only with a mail server (F2)", () => {
  assert.match(route, /mailConfigured: await mailIsUsable\(\)/);
  assert.match(page, /\{mailConfigured && !user\.deletedAt && \(/);
  assert.match(page, /onClick=\{\(\) => handleResendInvitation\(user\)\}/);
  assert.match(page, /fetch\(`\/api\/admin\/users\/\$\{user\.id\}\/invitation`, \{ method: "POST" \}\)/);
});

test("the landing page welcomes an invited person in its own words", () => {
  assert.match(landingPage, /invitation=\{einladung === "1"\}/);
  assert.match(landingForm, /t\.auth\.inviteTitle/);
  assert.match(landingForm, /invitation \? t\.auth\.inviteSubmit : t\.auth\.resetSubmit/);
});
