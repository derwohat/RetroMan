import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/api/auth";
import { prisma } from "@/lib/db/prisma";
import { isRegion } from "@/lib/region/region";
import { resolveRegion } from "@/lib/region/resolve";

type Context = { params: Promise<{ collectionId: string }> };

/**
 * Region override of one collection, for the signed-in person only.
 * `override` is null while the collection follows the person's own region;
 * `effective` is the region searches actually use.
 */
export async function GET(_req: NextRequest, { params }: Context): Promise<NextResponse> {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { collectionId } = await params;
  const owned = await prisma.collection.findFirst({ where: { id: collectionId, userId }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "Sammlung nicht gefunden." }, { status: 404 });

  const row = await prisma.collectionSettings.findUnique({
    where: { userId_collectionId: { userId, collectionId } },
    select: { regionOverride: true },
  });
  const override = isRegion(row?.regionOverride) ? row.regionOverride : null;
  // `profile` is what the collection would use without an override, so the
  // picker can say what "same as profile" currently means.
  const [effective, profile] = await Promise.all([resolveRegion(userId, collectionId), resolveRegion(userId, null)]);
  return NextResponse.json({ override, effective, profile });
}

export async function PUT(req: NextRequest, { params }: Context): Promise<NextResponse> {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { collectionId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
  const value = (body as { override?: unknown } | null)?.override;

  // Security-relevant: external input. Null means "follow the profile"; anything
  // else must be one of the known zones.
  if (value !== null && !isRegion(value)) {
    return NextResponse.json({ error: "Unbekannte Region." }, { status: 422 });
  }

  // The collection must belong to this person: the foreign key would accept
  // someone else's id, and the row would then name a collection that is not theirs.
  const owned = await prisma.collection.findFirst({ where: { id: collectionId, userId }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "Sammlung nicht gefunden." }, { status: 404 });

  await prisma.collectionSettings.upsert({
    where: { userId_collectionId: { userId, collectionId } },
    create: { userId, collectionId, regionOverride: value },
    update: { regionOverride: value },
  });

  const [effective, profile] = await Promise.all([resolveRegion(userId, collectionId), resolveRegion(userId, null)]);
  return NextResponse.json({ override: value, effective, profile });
}
