import test from "node:test";
import assert from "node:assert/strict";
import { canRestoreBySignIn, graceEnd, isPurgeDue, SELF_DELETION_GRACE_DAYS } from "./selfDeletion.ts";

const DAY = 24 * 60 * 60 * 1000;
const requested = new Date("2026-11-01T10:00:00.000Z");
const owned = { deletedAt: requested, deletionRequestedAt: requested };

test("the period is 30 days", () => {
  assert.equal(SELF_DELETION_GRACE_DAYS, 30);
  assert.equal(graceEnd(requested).getTime(), requested.getTime() + 30 * DAY);
});

test("the owner can restore on every day of the period", () => {
  assert.equal(canRestoreBySignIn(owned, requested), true);
  assert.equal(canRestoreBySignIn(owned, new Date(requested.getTime() + 29 * DAY)), true);
  assert.equal(canRestoreBySignIn(owned, new Date(requested.getTime() + 30 * DAY - 1)), true);
});

test("the last millisecond of the period restores, the first after it purges", () => {
  const end = graceEnd(requested);
  assert.equal(canRestoreBySignIn(owned, new Date(end.getTime() - 1)), true);
  assert.equal(isPurgeDue(owned, new Date(end.getTime() - 1)), false);
  assert.equal(canRestoreBySignIn(owned, end), false);
  assert.equal(isPurgeDue(owned, end), true);
});

test("an account an administrator deactivated is never restorable by sign-in and never purged", () => {
  const deactivated = { deletedAt: requested, deletionRequestedAt: null };
  const wayLater = new Date(requested.getTime() + 400 * DAY);
  assert.equal(canRestoreBySignIn(deactivated, requested), false);
  assert.equal(canRestoreBySignIn(deactivated, wayLater), false);
  assert.equal(isPurgeDue(deactivated, wayLater), false);
});

test("an active account is neither restorable nor due", () => {
  const active = { deletedAt: null, deletionRequestedAt: null };
  assert.equal(canRestoreBySignIn(active, requested), false);
  assert.equal(isPurgeDue(active, new Date(requested.getTime() + 400 * DAY)), false);
});

test("a leftover request date on an active account does not purge it", () => {
  // The date must be cleared on every restore; if it ever is not, an active
  // account must still be safe.
  const stale = { deletedAt: null, deletionRequestedAt: requested };
  assert.equal(isPurgeDue(stale, new Date(requested.getTime() + 400 * DAY)), false);
  assert.equal(canRestoreBySignIn(stale, requested), false);
});
