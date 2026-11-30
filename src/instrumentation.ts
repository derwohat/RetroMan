/**
 * Runs once when the server process starts (Next.js instrumentation).
 * Used to start the daily removal of accounts whose owner deleted them.
 */
export async function register(): Promise<void> {
  // Only the Node.js server has the database and the file system; the edge
  // runtime and the build must not start a timer.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { startAccountPurgeSchedule } = await import("@/lib/account/purgeSchedule");
  startAccountPurgeSchedule();
}
