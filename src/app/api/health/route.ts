import { NextResponse } from "next/server";
import { CURRENT_VERSION } from "@/data/changelog";
import { prisma } from "@/lib/db/prisma";
import { buildHealth } from "@/lib/health/health";

/**
 * Which version runs and whether the database answers — readable without a
 * session (see PUBLIC_PATHS in proxy.ts). Monitoring, the Docker host and the
 * dashboard that compares the running version with the newest release use it.
 *
 * Never cached: the answer is worth something only if it describes the moment
 * of the request. What it says and what it keeps back is in lib/health/health.ts.
 */
export async function GET(): Promise<NextResponse> {
  const { httpStatus, body } = await buildHealth(CURRENT_VERSION, () => prisma.$queryRaw`SELECT 1`);
  return NextResponse.json(body, { status: httpStatus, headers: { "Cache-Control": "no-store" } });
}
