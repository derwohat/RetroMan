import { purgeDueAccounts } from "@/lib/account/purge";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Shortly after the start rather than at once: the server first answers requests. */
const FIRST_RUN_DELAY_MS = 60 * 1000;

const STARTED_FLAG = "__retromanAccountPurgeStarted";

async function runOnce(): Promise<void> {
  try {
    const { removed, failed } = await purgeDueAccounts(new Date());
    if (removed > 0 || failed > 0) {
      console.info(`[account-purge] removed ${removed} account(s), ${failed} failed`);
    }
  } catch (error) {
    // A failed run must never take the server down; the next day tries again.
    console.error("[account-purge] run failed", error);
  }
}

/**
 * Starts the daily purge of accounts whose owner deleted them 30 days ago.
 * Called once per server process from src/instrumentation.ts. RetroMan runs as a
 * single instance; a second run on the same day would find nothing to do.
 */
export function startAccountPurgeSchedule(): void {
  const scope = globalThis as Record<string, unknown>;
  if (scope[STARTED_FLAG]) return; // a development reload must not start a second timer
  scope[STARTED_FLAG] = true;

  // unref: the timers must not keep the process alive on their own.
  setTimeout(() => {
    void runOnce();
    setInterval(() => void runOnce(), DAY_MS).unref();
  }, FIRST_RUN_DELAY_MS).unref();
}
