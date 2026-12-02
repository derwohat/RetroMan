import { prisma } from "@/lib/db/prisma";
import { removeUploadedFile } from "@/lib/uploads/removeUpload";
import { SELF_DELETION_GRACE_DAYS } from "@/lib/account/selfDeletion";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type PurgeSummary = { removed: number; failed: number };

/**
 * Removes the accounts whose owner deleted them and whose 30-day period is over:
 * first their image files, then the account, whose collections, entries and
 * the rest follow through the database's cascade.
 *
 * Only accounts with `deletionRequestedAt` are considered. An account an
 * administrator deactivated has only `deletedAt` and is never touched here.
 *
 * Files go first and any failure keeps the account: deleting the rows first
 * would leave files nobody can find again. The account is picked up again at the
 * next run. Safe to run twice: a second run finds nothing.
 */
export async function purgeDueAccounts(now: Date): Promise<PurgeSummary> {
  const cutoff = new Date(now.getTime() - SELF_DELETION_GRACE_DAYS * MS_PER_DAY);
  const due = await prisma.user.findMany({
    where: { deletedAt: { not: null }, deletionRequestedAt: { not: null, lte: cutoff } },
    select: { id: true },
  });

  const summary: PurgeSummary = { removed: 0, failed: 0 };
  for (const { id } of due) {
    try {
      const images = await prisma.itemImage.findMany({
        where: { item: { userId: id } },
        select: { url: true, filePath: true },
      });
      for (const image of images) {
        await removeUploadedFile(image.url);
        await removeUploadedFile(image.filePath);
      }
      // The photo of a grading case is a file of the account, too (1.17).
      const cases = await prisma.gradingInfo.findMany({
        where: { item: { userId: id }, caseImagePath: { not: null } },
        select: { caseImagePath: true },
      });
      for (const grading of cases) await removeUploadedFile(grading.caseImagePath);
      // Conditional again: an account restored in the meantime has lost both
      // fields and is no longer matched.
      const deleted = await prisma.user.deleteMany({
        where: { id, deletedAt: { not: null }, deletionRequestedAt: { not: null, lte: cutoff } },
      });
      if (deleted.count > 0) summary.removed += 1;
    } catch (error) {
      summary.failed += 1;
      // The id only: nothing personal in the log.
      console.error(`[account-purge] account ${id} could not be removed, will retry`, error);
    }
  }
  return summary;
}
