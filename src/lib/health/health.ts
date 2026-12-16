/**
 * What `/api/health` answers, kept apart from the route so it can be tested
 * without a database.
 *
 * The endpoint is open to anyone on purpose: monitoring, the Docker host and
 * the dashboard that compares the running version with the newest release have
 * no session. So it says two things and nothing else: which version runs and
 * whether the database answers. An error detail never leaves the server; the
 * caller learns that the database is down, not why.
 *
 * The version is part of the answer on both paths. A database that is down says
 * nothing about the version, and holding it back would hide the running version
 * exactly when something is being rolled out.
 */

/** A database that does not answer within this time counts as down, so the endpoint itself never hangs. */
export const HEALTH_DB_TIMEOUT_MS = 3000;

export type HealthBody = {
  status: "ok" | "error";
  version: string;
  db: "ok" | "error";
};

export type HealthResult = {
  httpStatus: 200 | 503;
  body: HealthBody;
};

class ProbeTimeout extends Error {
  constructor(timeoutMs: number) {
    super(`database probe did not answer within ${timeoutMs} ms`);
  }
}

/** Runs the probe, giving up after the limit. The timer is always cleared, so a quick answer leaves nothing behind. */
async function withTimeout(probe: () => Promise<unknown>, timeoutMs: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ProbeTimeout(timeoutMs)), timeoutMs);
  });
  try {
    await Promise.race([probe(), limit]);
  } finally {
    clearTimeout(timer);
  }
}

export async function buildHealth(
  version: string,
  probeDatabase: () => Promise<unknown>,
  timeoutMs: number = HEALTH_DB_TIMEOUT_MS,
): Promise<HealthResult> {
  try {
    await withTimeout(probeDatabase, timeoutMs);
  } catch (error) {
    // Only the server log gets the reason; the answer to the caller stays generic.
    console.error("[health] database not reachable", error);
    return { httpStatus: 503, body: { status: "error", version, db: "error" } };
  }
  return { httpStatus: 200, body: { status: "ok", version, db: "ok" } };
}
