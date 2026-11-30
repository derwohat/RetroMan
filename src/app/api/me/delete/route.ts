import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { SELF_DELETION_GRACE_DAYS } from "@/lib/account/selfDeletion";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { password } = await req.json();
  if (!password) return NextResponse.json({ error: "Passwort erforderlich." }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "Benutzer nicht gefunden." }, { status: 404 });

  const valid = await verifyPassword(user.passwordHash, password as string);
  if (!valid) return NextResponse.json({ error: "Falsches Passwort." }, { status: 400 });

  // Last-admin lock, the same rule as for an administrator changing someone
  // else (src/lib/auth/adminGuards.ts). The self-protection half of that guard
  // does not apply: deleting one's own account is the owner's own decision. But
  // the installation must keep an active administrator, or nobody could manage
  // users or settings any more and the account could not be taken back.
  if (user.role === "ADMIN") {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", deletedAt: null } });
    if (activeAdmins <= 1) {
      return NextResponse.json(
        { error: "Es muss mindestens ein aktiver Administrator bleiben. Ernenne zuerst eine andere Person zum Administrator." },
        { status: 409 },
      );
    }
  }

  // The account stops working now; the final removal comes after
  // SELF_DELETION_GRACE_DAYS, from the daily run (src/lib/account/purge.ts).
  // deletionRequestedAt, not deletedAt, starts the period: deletedAt is also
  // what an administrator's deactivation sets.
  const now = new Date();
  await prisma.user.update({
    where: { id: session.user.id },
    data: { deletedAt: now, deletionRequestedAt: now },
  });

  return NextResponse.json({ success: true, graceDays: SELF_DELETION_GRACE_DAYS });
}
