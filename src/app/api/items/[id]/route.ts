import { NextRequest, NextResponse } from "next/server";
import { unlink } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { auth } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { authBypassEnabled } from "@/lib/auth/devBypass";
import { parseItemFields } from "@/lib/api/itemFields";
import { checkLinkedFieldValues } from "@/lib/tags/linkedField";
import { checkCustomFieldIds, checkTagLinks } from "@/lib/api/itemRefs";

const UPLOAD_DIR =
  process.env.NODE_ENV === "production"
    ? "/app/uploads"
    : join(process.cwd(), "public", "uploads");

async function deleteUploadFile(url: string) {
  if (!url.startsWith("/api/uploads/") && !url.startsWith("/uploads/")) return;
  const filename = url.split("/").pop();
  if (!filename || filename.includes("..")) return;
  const filePath = join(UPLOAD_DIR, filename);
  if (existsSync(filePath)) await unlink(filePath).catch(() => {});
}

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

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const item = await prisma.item.findFirst({
      where: { id, userId },
      include: {
        images: { orderBy: { order: "asc" } },
        tags: { include: { tagValue: true, tagGroup: true } },
        collection: {
          include: {
            fields: { orderBy: { order: "asc" } },
            tagGroups: { select: { groupId: true, showInView: true } },
          },
        },
        customFields: { include: { field: true } },
        grading: true,
      },
    });

    if (!item) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Datenbankfehler." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { imageUrl, tags, customFields: customFieldsInput, collectionId: _colId, userId: _uid, ...rest } = body;

  const parsed = parseItemFields(rest);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.message, field: parsed.field }, { status: 422 });
  }
  const data = parsed.data;

  // Codebook docs/data-standards.md, rule 3 — same check as on create. Only
  // the fields the request actually carries are looked at, so a PATCH that
  // changes the title alone is not refused over a shop someone else entered
  // before the list existed.
  const listen = await checkLinkedFieldValues(data as Record<string, unknown>, userId);
  if (!listen.ok) {
    return NextResponse.json({ error: listen.message, field: listen.field }, { status: 422 });
  }

  // Security-relevant: whose entry is this, and do the ids it carries belong to
  // this person? A foreign entry answered 500 from the update below (nothing
  // was changed); it is "not found". Field and tag ids are checked before
  // anything is written (up to 1.16.0 an id of someone else's field was stored
  // on one's own entry and its name came back with the answer).
  const own = await prisma.item.findFirst({ where: { id, userId }, select: { collectionId: true } });
  if (!own) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
  if (Array.isArray(customFieldsInput)) {
    const ids = (customFieldsInput as Array<{ fieldId?: unknown }>).map((cf) => cf?.fieldId).filter((x): x is string => typeof x === "string");
    const fieldCheck = await checkCustomFieldIds(own.collectionId, ids);
    if (!fieldCheck.ok) return NextResponse.json({ error: fieldCheck.message }, { status: 422 });
  }
  let tagLinks: Array<{ tagValueId: string; groupId: string }> = [];
  if (Array.isArray(tags)) {
    const tagCheck = await checkTagLinks(userId, tags);
    if (!tagCheck.ok) return NextResponse.json({ error: tagCheck.message }, { status: 422 });
    tagLinks = tagCheck.links;
  }

  // tags as array of { tagValueId, groupId }
  let tagsUpdate = {};
  if (Array.isArray(tags)) {
    tagsUpdate = {
      tags: {
        deleteMany: {},
        ...(tagLinks.length > 0
          ? { create: tagLinks.map(({ tagValueId, groupId }) => ({ tagValueId, groupId })) }
          : {}),
      },
    };
  }

  const item = await prisma.item.update({
    where: { id, userId },
    data: {
      ...data,
      ...tagsUpdate,
      ...(imageUrl !== undefined
        ? {
            images: {
              deleteMany: { isPrimary: true },
              ...(imageUrl ? { create: [{ url: imageUrl, order: 0, isPrimary: true }] } : {}),
            },
          }
        : {}),
    },
    include: { images: true, tags: { include: { tagValue: true, tagGroup: true } } },
  });

  if (Array.isArray(customFieldsInput)) {
    for (const cf of customFieldsInput as Array<{ fieldId: string; value: string | null }>) {
      if (!cf.fieldId) continue;
      if (cf.value === null || cf.value === "") {
        await prisma.itemCustomField.deleteMany({ where: { itemId: id, fieldId: cf.fieldId } });
      } else {
        await prisma.itemCustomField.upsert({
          where: { itemId_fieldId: { itemId: id, fieldId: cf.fieldId } },
          create: { itemId: id, fieldId: cf.fieldId, value: cf.value },
          update: { value: cf.value },
        });
      }
    }
  }

  return NextResponse.json(item);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const item = await prisma.item.findFirst({ where: { id, userId }, include: { images: true } });
  if (item) {
    for (const img of item.images) {
      await deleteUploadFile(img.url ?? img.filePath ?? "");
    }
  }

  await prisma.item.delete({ where: { id, userId } });
  return NextResponse.json({ success: true });
}
