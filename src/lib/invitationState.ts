/**
 * Where an account stands with its invitation, for the user list.
 *
 * Codebook docs/operations.md, "Die Einladung ist ein Link, kein Passwort",
 * point 4: an invitation that got lost, went to spam or ran out must be easy
 * to send again — so the list has to show which accounts are still waiting.
 *
 * Kept free of database and framework imports so it can be tested on its own.
 */

export type InvitationState =
  | { state: "open"; expiresAt: string }
  | { state: "expired" }
  | { state: "undelivered" }
  | null;

export interface InvitationFacts {
  lastLoginAt: Date | null;
  mustChangePassword: boolean;
  deletedAt: Date | null;
  /** The account's most recent link, invitation or reset. */
  latestToken: { expiresAt: Date; usedAt: Date | null } | null;
}

/**
 * - `null`: nothing to show. The account has signed in, has been deleted, has
 *   set a password through a link, or never had a link at all (created
 *   without a mail server, with a one-time password the admin handed over).
 * - `open`: the latest link can still be redeemed.
 * - `expired`: the latest link ran out unused.
 * - `undelivered`: the latest link was withdrawn unused. Redeeming a link
 *   would have cleared mustChangePassword, and issuing a newer one would have
 *   made that one the latest — so what is left is the withdrawal after a
 *   failed send (lib/invitation.ts). The admin may have handed over a
 *   one-time password since; the badge still says the mail did not arrive.
 */
export function invitationState(facts: InvitationFacts, now: Date): InvitationState {
  if (facts.deletedAt || facts.lastLoginAt) return null;
  // Redeeming a link clears mustChangePassword (api/auth/reset-password);
  // an account that has set its own password is no longer waiting.
  if (!facts.mustChangePassword) return null;
  const token = facts.latestToken;
  if (!token) return null;
  if (token.usedAt) return { state: "undelivered" };
  if (token.expiresAt > now) return { state: "open", expiresAt: token.expiresAt.toISOString() };
  return { state: "expired" };
}
