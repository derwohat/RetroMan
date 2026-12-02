import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/api/auth";
import { prisma } from "@/lib/db/prisma";
import { sniffImage } from "@/lib/uploads/sniffImage";
import { removeFilesQuietly, storeUpload } from "@/lib/uploads/itemFiles";

/**
 * The photo of a grading case (1.17): one per entry, kept in
 * `GradingInfo.caseImagePath`. It needs the grading itself first (service and
 * score), because that is the row that carries the path.
 *
 * Security-relevant, in this order: the session decides whose entry this is; the
 * size is limited before the body is read; what the file is comes from its
 * content, not from its name or the type the browser claims; the address that is
 * stored comes from the server, never from the request.
 */

/**
 * Next buffers a request body in the proxy only up to 10 MB and silently cuts
 * the rest (proxyClientMaxBodySize, default 10 MB, no error). So the limit that
 * counts is the size of the WHOLE request; a file that cannot fit with its
 * multipart framing is refused as too large instead of arriving cut off.
 */
const MAX_BODY = 10 * 1024 * 1024;
const MAX_SIZE = MAX_BODY - 64 * 1024;

type Context = { params: Promise<{ id: string }> };

async function ownGrading(id: string, userId: string) {
  return prisma.gradingInfo.findFirst({ where: { itemId: id, item: { userId } }, select: { id: true, caseImagePath: true } });
}

export async function POST(req: NextRequest, { params }: Context) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const item = await prisma.item.findFirst({ where: { id, userId }, select: { id: true } });
  if (!item) return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  const grading = await ownGrading(id, userId);
  if (!grading) return NextResponse.json({ error: "Trage zuerst Dienst und Wertung ein." }, { status: 409 });

  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY) {
    return NextResponse.json({ error: "Datei zu groß (höchstens 10 MB)." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Die Anfrage enthält keine Datei." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Keine Datei." }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: "Die Datei ist leer." }, { status: 400 });
  if (file.size > MAX_SIZE) return NextResponse.json({ error: "Datei zu groß (höchstens 10 MB)." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return NextResponse.json({ error: "Nur JPEG, PNG, WebP oder GIF." }, { status: 422 });

  let url: string;
  try {
    url = await storeUpload(bytes, kind.ext);
  } catch (error) {
    // The usual cause is a bind-mounted directory the service cannot write to.
    console.error("[grading-photo] file could not be written", error);
    return NextResponse.json({ error: "Das Bild konnte nicht gespeichert werden. Der Grund steht im Serverprotokoll." }, { status: 500 });
  }

  try {
    await prisma.gradingInfo.update({ where: { id: grading.id }, data: { caseImagePath: url } });
  } catch (error) {
    console.error("[grading-photo] row could not be updated", error);
    await removeFilesQuietly([url]);
    return NextResponse.json({ error: "Das Bild konnte nicht gespeichert werden." }, { status: 500 });
  }
  // The photo it replaces is gone only now that the new one is in place.
  if (grading.caseImagePath) await removeFilesQuietly([grading.caseImagePath]);
  return NextResponse.json({ caseImagePath: url }, { status: 200 });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const grading = await ownGrading(id, userId);
  if (!grading) return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });

  await prisma.gradingInfo.update({ where: { id: grading.id }, data: { caseImagePath: null } });
  if (grading.caseImagePath) await removeFilesQuietly([grading.caseImagePath]);
  return NextResponse.json({ caseImagePath: null });
}
