import { prisma } from "@/lib/db/prisma";

/**
 * Takes an owner's deletion back: the account can sign in again and the period
 * is over. Conditional on `deletionRequestedAt` still being set, so it can
 * never reactivate an account an administrator deactivated, and a restore that
 * races with the daily purge does nothing once the account is gone.
 *
 * @returns true when an account was restored
 */
export async function restoreSelfDeletedAccount(userId: string): Promise<boolean> {
  const result = await prisma.user.updateMany({
    where: { id: userId, deletionRequestedAt: { not: null } },
    data: { deletedAt: null, deletionRequestedAt: null },
  });
  return result.count > 0;
}
