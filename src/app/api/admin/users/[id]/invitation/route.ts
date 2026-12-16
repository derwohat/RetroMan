import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { authBypassEnabled } from "@/lib/auth/devBypass";
import { prisma } from "@/lib/db/prisma";
import { mailIsConfigured } from "@/lib/mailer";
import { sendInvitation } from "@/lib/invitation";
import { INVITE_TTL_MS } from "@/lib/passwordReset";
import { rateLimit } from "@/lib/rateLimit";

/**
 * Send the invitation again — Codebook docs/operations.md, "Die Einladung ist
 * ein Link, kein Passwort", points 4 and 5. Without it the only way out of a
 * lost invitation was "Passwort zurücksetzen", which tells a new colleague
 * they forgot a password they never had.
 *
 * Only for accounts that have never signed in. For an account in use the
 * admin-set one-time password stays the recovery path; that was never part of
 * this standard.
 */

// Per target account, not per admin: what this protects is the inbox of the
// person being invited, which several admins share.
const RESEND_LIMIT = 3;
const RESEND_WINDOW_MS = 10 * 60_000;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  // SECURITY: admin only. Signed in but not permitted is 403, never 401 — a
  // 401 reads as an expired session and sends the browser to the sign-in page.
  const session = await auth();
  if (!authBypassEnabled()) {
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, name: true, email: true, lastLoginAt: true, deletedAt: true },
  });
  if (!user || user.deletedAt) {
    return NextResponse.json({ error: "NotFound" }, { status: 404 });
  }
  if (user.lastLoginAt) {
    return NextResponse.json({ error: "AlreadySignedIn" }, { status: 409 });
  }
  // Without a mail server there is nothing to send; the list offers the
  // one-time password instead, and says why.
  if (!mailIsConfigured()) {
    return NextResponse.json({ error: "MailNotConfigured" }, { status: 409 });
  }

  const limit = rateLimit(`invitation:resend:${user.id}`, RESEND_LIMIT, RESEND_WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "RateLimited", retryAfterSecs: limit.retryAfterSecs },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSecs) } },
    );
  }

  const sentAt = Date.now();
  const outcome = await sendInvitation(user, session?.user?.id ?? null);
  if (outcome.status !== "sent") {
    // The server's own words, so the admin knows what to fix (Codebook
    // docs/operations.md). The old link is already withdrawn either way.
    return NextResponse.json({ error: "MailFailed", mailError: outcome.error }, { status: 502 });
  }

  return NextResponse.json({
    invitation: { state: "open", expiresAt: new Date(sentAt + INVITE_TTL_MS).toISOString() },
  });
}
