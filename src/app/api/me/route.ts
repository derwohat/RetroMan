import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { authBypassEnabled } from "@/lib/auth/devBypass";
import { isRegion } from "@/lib/region/region";

async function getUser() {
  if (authBypassEnabled()) {
    return prisma.user.findFirst({
      where: { deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true, preferredLanguage: true, preferredRegion: true, mfaEnabled: true },
    });
  }
  const session = await auth();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, preferredLanguage: true, preferredRegion: true, mfaEnabled: true },
  });
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(user);
}

export async function PATCH(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, preferredLanguage, preferredRegion } = body as {
    name?: string; preferredLanguage?: string; preferredRegion?: unknown;
  };

  // Security-relevant: external input. Only the known zones may be stored, so
  // a crafted request cannot put arbitrary text into the column.
  if (preferredRegion !== undefined && !isRegion(preferredRegion)) {
    return NextResponse.json({ error: "Unbekannte Region." }, { status: 422 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      ...(name?.trim() ? { name: name.trim() } : {}),
      ...(preferredLanguage ? { preferredLanguage } : {}),
      ...(preferredRegion ? { preferredRegion } : {}),
    },
    select: { id: true, name: true, email: true, role: true, preferredLanguage: true, preferredRegion: true, mfaEnabled: true },
  });

  return NextResponse.json(updated);
}
