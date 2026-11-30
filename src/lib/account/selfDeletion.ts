/**
 * The 30-day period after an account owner deleted the account.
 *
 * Within it the owner can take the deletion back by signing in; after it a
 * daily run removes the account for good. Kept free of database and framework
 * imports so the rules can be checked on their own.
 *
 * Two fields, two meanings, on purpose:
 *  - `deletedAt` means "this account cannot sign in". It is also set when an
 *    administrator deactivates an account, and every existing guard reads it.
 *  - `deletionRequestedAt` is set only by the owner's own deletion. Only it
 *    starts the period, so a deactivated account is never purged.
 */

/** Days between the owner's deletion and the final removal. */
export const SELF_DELETION_GRACE_DAYS = 30;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type AccountDeletionState = {
  deletedAt: Date | null;
  deletionRequestedAt: Date | null;
};

/** The moment the period ends: from then on the account is due for removal. */
export function graceEnd(requestedAt: Date): Date {
  return new Date(requestedAt.getTime() + SELF_DELETION_GRACE_DAYS * MS_PER_DAY);
}

/**
 * May the owner take the deletion back right now? Only for an account the
 * owner deleted and only until the period ends. An account an administrator
 * deactivated never qualifies, whatever its dates are.
 */
export function canRestoreBySignIn(state: AccountDeletionState, now: Date): boolean {
  if (state.deletedAt === null || state.deletionRequestedAt === null) return false;
  return now.getTime() < graceEnd(state.deletionRequestedAt).getTime();
}

/** Is the account an owner deleted, and is its period over? */
export function isPurgeDue(state: AccountDeletionState, now: Date): boolean {
  if (state.deletedAt === null || state.deletionRequestedAt === null) return false;
  return now.getTime() >= graceEnd(state.deletionRequestedAt).getTime();
}
