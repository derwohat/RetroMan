import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { authBypassEnabled } from "@/lib/auth/devBypass";
import { fileUnknownLinkedValues } from "@/lib/tags/linkedField";

async function getUserId(): Promise<string | null> {
  if (authBypassEnabled()) {
    const user = await prisma.user.findFirst({ where: { deletedAt: null }, orderBy: { createdAt: "asc" } });
    return user?.id ?? null;
  }
  const session = await auth();
  return session?.user?.id ?? null;
}

type ImportItem = {
  title: string;
  collection?: string;
  year?: number | null;
  condition?: string | null;
  itemStatus?: string | null;
  collectionStatus?: string;
  isFavorite?: boolean;
  rating?: number | null;
  purchasePrice?: number | null;
  purchaseDate?: string | null;
  soldPrice?: number | null;
  soldDate?: string | null;
  store?: string | null;
  location?: string | null;
  quantity?: number;
  barcode?: string | null;
  description?: string | null;
  notes?: string | null;
  images?: Array<{ url?: string | null; isPrimary?: boolean }>;
};

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { items?: ImportItem[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON." }, { status: 400 });
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "Keine Items im Import gefunden." }, { status: 400 });
  }

  if (body.items.length > 5000) {
    return NextResponse.json({ error: "Maximal 5000 Items pro Import." }, { status: 400 });
  }

  // Security-relevant: only this person's own collections. Without the filter an
  // import could file items into someone else's collection, by name or as the
  // fallback to the first collection of anyone (up to 1.14.0).
  const collections = await prisma.collection.findMany({ where: { userId }, orderBy: { order: "asc" } });
  if (collections.length === 0) {
    return NextResponse.json({ error: "Keine Sammlung vorhanden. Bitte zuerst eine Sammlung anlegen." }, { status: 400 });
  }

  const collectionByName = new Map(collections.map((c) => [c.name.toLowerCase(), c.id]));
  const defaultCollectionId = collections[0].id;

  const VALID_CONDITIONS = new Set(["MINT", "VERY_GOOD", "GOOD", "USED", "POOR"]);
  const VALID_STATUSES = new Set(["OPENED", "CIB", "SEALED", "GRADED"]);

  let created = 0;
  let skipped = 0;

  // Codebook docs/data-standards.md, rule 3: the import is exempt from the
  // check — a foreign stock would fail a whole row over one unknown word —
  // but it files the unknown values in the list first, so they are visible
  // and can be tidied instead of silently diverging from it.
  const listenwerte = await fileUnknownLinkedValues(
    body.items.map((raw) => ({ store: raw.store ?? null, location: raw.location ?? null })),
    userId,
  );

  for (const raw of body.items) {
    if (!raw.title?.trim()) { skipped++; continue; }

    const collectionId = raw.collection
      ? (collectionByName.get(raw.collection.toLowerCase()) ?? defaultCollectionId)
      : defaultCollectionId;

    try {
      await prisma.item.create({
        data: {
          userId,
          collectionId,
          title: raw.title.trim(),
          year: raw.year ?? null,
          condition: (raw.condition && VALID_CONDITIONS.has(raw.condition)) ? raw.condition as never : null,
          itemStatus: (raw.itemStatus && VALID_STATUSES.has(raw.itemStatus)) ? raw.itemStatus as never : null,
          collectionStatus: raw.collectionStatus === "WISHLIST" ? "WISHLIST" : raw.collectionStatus === "SOLD" ? "SOLD" : "OWNED",
          // The sale only exists on a sold entry (1.19).
          soldPrice: raw.collectionStatus === "SOLD" ? (raw.soldPrice ?? null) : null,
          soldDate: raw.collectionStatus === "SOLD" && raw.soldDate ? new Date(raw.soldDate) : null,
          isFavorite: raw.isFavorite ?? false,
          rating: raw.rating ?? null,
          purchasePrice: raw.purchasePrice ?? null,
          purchaseDate: raw.purchaseDate ? new Date(raw.purchaseDate) : null,
          store: raw.store ?? null,
          location: raw.location ?? null,
          quantity: raw.quantity ?? 1,
          barcode: raw.barcode ?? null,
          description: raw.description ?? null,
          notes: raw.notes ?? null,
          images: raw.images?.length
            ? {
                create: raw.images
                  .filter((img) => img.url)
                  .slice(0, 10)
                  .map((img, i) => ({ url: img.url!, order: i, isPrimary: img.isPrimary ?? i === 0 })),
              }
            : undefined,
        },
      });
      created++;
    } catch {
      skipped++;
    }
  }

  // The number of newly filed list values travels with the report: an import
  // that quietly grew the list is worth saying out loud.
  return NextResponse.json({ created, skipped, newListValues: listenwerte });
}
