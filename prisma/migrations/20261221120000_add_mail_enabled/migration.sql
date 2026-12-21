-- "Verwenden" switch for the mail route (1.24). Additive only: one new column
-- that defaults to on, so a mail server that was already set up keeps sending.
ALTER TABLE "AppSettings" ADD COLUMN "mailEnabled" BOOLEAN NOT NULL DEFAULT true;
