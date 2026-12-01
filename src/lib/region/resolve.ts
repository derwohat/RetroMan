import { prisma } from "@/lib/db/prisma";
import { effectiveRegion, type Region } from "@/lib/region/region";

/**
 * The region a search should favour for this person in this collection.
 *
 * Both lookups are scoped to `userId`: a collection id taken from the request
 * must never reveal or use another person's setting.
 */
export async function resolveRegion(userId: string, collectionId: string | null): Promise<Region> {
  const [user, override] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { preferredRegion: true } }),
    collectionId
      ? prisma.collectionSettings.findUnique({
          where: { userId_collectionId: { userId, collectionId } },
          select: { regionOverride: true },
        })
      : Promise.resolve(null),
  ]);
  return effectiveRegion(override?.regionOverride, user?.preferredRegion);
}
