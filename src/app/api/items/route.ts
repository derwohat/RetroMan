import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { authBypassEnabled } from "@/lib/auth/devBypass";
import { parseItemFields } from "@/lib/api/itemFields";
import { checkLinkedFieldValues } from "@/lib/tags/linkedField";
import { checkTagLinks } from "@/lib/api/itemRefs";

async function getUserId(): Promise<string | null> {
  if (authBypassEnabled()) {
    const user = await prisma.user.findFirst({
      where: { deletedAt: null },
      orderBy: { createdAt: "asc" },
    });
    return user?.id ?? null;
  }
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const collectionId = searchParams.get("collectionId");
  const search = searchParams.get("search") ?? "";
  const condition = searchParams.get("condition");
  const collectionStatus = searchParams.get("collectionStatus");
  const isFavorite = searchParams.get("isFavorite");
  const sortBy = searchParams.get("sortBy") ?? "title";
  const sortOrder = (searchParams.get("sortOrder") ?? "asc") as "asc" | "desc";

  const allowedSorts = ["title", "year", "createdAt", "purchasePrice", "condition"];
  const safeSort = allowedSorts.includes(sortBy) ? sortBy : "title";

  const items = await prisma.item.findMany({
    where: {
      userId,
      ...(collectionId ? { collectionId } : {}),
      ...(search ? {
        OR: [
          { title:   { contains: search, mode: "insensitive" } },
          { barcode: { contains: search, mode: "insensitive" } },
          { store:    { contains: search, mode: "insensitive" } },
          { location: { contains: search, mode: "insensitive" } },
          { tags: { some: { tagValue: { value: { contains: search, mode: "insensitive" } } } } },
          ...(/^\d{4}$/.test(search) ? [{ year: parseInt(search) }] : []),
        ],
      } : {}),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...(condition ? { condition: condition as any } : {}),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...(collectionStatus ? { collectionStatus: collectionStatus as any } : {}),
      ...(isFavorite === "true" ? { isFavorite: true } : {}),
    },
    include: {
      images: { orderBy: { order: "asc" } },
      tags: { include: { tagValue: true, tagGroup: true } },
      customFields: { include: { field: true } },
      collection: { select: { id: true, name: true, icon: true, mediaType: true } },
    },
    orderBy: { [safeSort]: sortOrder },
  });

  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  // tags as array of { tagValueId, groupId }
  const { collectionId, title, imageUrl, tags, ...rest } = body;

  if (!collectionId || typeof collectionId !== "string" || !title?.trim()) {
    return NextResponse.json({ error: "Sammlung und Titel erforderlich." }, { status: 400 });
  }

  // Security-relevant: the collection id comes from the request. Without this
  // lookup an entry could be filed in someone else's collection (up to 1.14.1):
  // it kept the sender's userId, counted in the other person's collection,
  // never showed in their list, and went with it when they deleted it.
  const ownCollection = await prisma.collection.findFirst({ where: { id: collectionId, userId }, select: { id: true } });
  if (!ownCollection) {
    return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  }

  const parsed = parseItemFields(rest);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.message, field: parsed.field }, { status: 422 });
  }
  const itemData = parsed.data;

  // Codebook docs/data-standards.md, rule 3: where a list is the source, the
  // API checks it. The select box in the form is a convenience, not an
  // assurance.
  const listen = await checkLinkedFieldValues(itemData as Record<string, unknown>, userId);
  if (!listen.ok) {
    return NextResponse.json({ error: listen.message, field: listen.field }, { status: 422 });
  }

  // The tag ids come from the request: only values of shared groups or of the
  // caller's own (the same rule as when an entry is edited).
  let tagLinks: Array<{ tagValueId: string; groupId: string }> = [];
  if (Array.isArray(tags)) {
    const tagCheck = await checkTagLinks(userId, tags);
    if (!tagCheck.ok) return NextResponse.json({ error: tagCheck.message }, { status: 422 });
    tagLinks = tagCheck.links;
  }

  try {
    const item = await prisma.item.create({
      data: {
        ...itemData,
        // After the spread on purpose: before it, a body carrying its own
        // userId won and filed the entry under someone else's account.
        userId,
        collectionId,
        title: title.trim(),
        ...(imageUrl ? { images: { create: [{ url: imageUrl, order: 0, isPrimary: true }] } } : {}),
        ...(tagLinks.length > 0
          ? { tags: { create: tagLinks.map(({ tagValueId, groupId }) => ({ tagValueId, groupId })) } }
          : {}),
      },
      include: { images: true, tags: { include: { tagValue: true, tagGroup: true } } },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (err) {
    console.error("[POST /api/items]", err);
    return NextResponse.json({ error: "Datenbankfehler beim Erstellen des Eintrags." }, { status: 500 });
  }
}
