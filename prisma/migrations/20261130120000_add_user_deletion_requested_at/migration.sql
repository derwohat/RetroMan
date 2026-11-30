-- Marks an account the owner deleted, so the 30-day period before the final removal
-- applies to those accounts only and never to ones an administrator deactivated.
-- Additive only: a new empty column, no existing row changes.
ALTER TABLE "User" ADD COLUMN "deletionRequestedAt" TIMESTAMP(3);
