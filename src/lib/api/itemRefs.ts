/**
 * References an item request carries by id: tag values and custom fields.
 *
 * Security-relevant. Both arrive as bare ids from the client. Without a check
 * an id of someone else's field or tag could be attached to one's own entry; the
 * answer then carried that field's name, type and collection (or the tag's
 * text) back to the sender. A cuid is not guessable, but an id that has leaked
 * once (an export, a shared screenshot) must not open anything.
 */

import { prisma } from "@/lib/db/prisma";

export type TagLink = { tagValueId: string; groupId: string };

const isString = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 64;

/**
 * A tag link is valid if the value exists in the group it names and the group is
 * a shared one (no owner, the seeded groups) or the caller's own.
 */
export async function checkTagLinks(
  userId: string,
  links: unknown[],
): Promise<{ ok: true; links: TagLink[] } | { ok: false; message: string }> {
  const parsed: TagLink[] = [];
  for (const l of links) {
    if (typeof l !== "object" || l === null) return { ok: false, message: "Ungültiges Schlagwort." };
    const { tagValueId, groupId } = l as Record<string, unknown>;
    if (!isString(tagValueId) || !isString(groupId)) return { ok: false, message: "Ungültiges Schlagwort." };
    parsed.push({ tagValueId, groupId });
  }
  if (parsed.length === 0) return { ok: true, links: [] };

  const found = await prisma.tagValue.findMany({
    where: { id: { in: parsed.map((l) => l.tagValueId) }, group: { OR: [{ userId: null }, { userId }] } },
    select: { id: true, groupId: true },
  });
  const byId = new Map(found.map((v) => [v.id, v.groupId]));
  for (const l of parsed) {
    if (byId.get(l.tagValueId) !== l.groupId) return { ok: false, message: "Unbekanntes Schlagwort." };
  }
  return { ok: true, links: parsed };
}

/** Every field id has to belong to the collection the entry lives in. */
export async function checkCustomFieldIds(
  collectionId: string,
  ids: string[],
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (ids.length === 0) return { ok: true };
  if (!ids.every(isString)) return { ok: false, message: "Ungültiges Feld." };
  const found = await prisma.collectionField.findMany({
    where: { collectionId, id: { in: ids } },
    select: { id: true },
  });
  const known = new Set(found.map((f) => f.id));
  return ids.every((id) => known.has(id)) ? { ok: true } : { ok: false, message: "Unbekanntes Feld." };
}
