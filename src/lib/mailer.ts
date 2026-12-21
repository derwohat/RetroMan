import nodemailer, { type Transporter } from "nodemailer";
import { prisma } from "@/lib/db/prisma";

// SMTP_* variable names follow the Man-Suite convention (Codebook
// docs/operations.md). An empty SMTP_HOST means "no mail server configured",
// which is the normal state in local development, not an error.
//
// nodemailer is pinned to ^10.4 via package.json overrides rather than the
// ^7/^8 next-auth peer-depends on for its optional email provider. ^9 came
// with GHSA-p6gq-j5cr-w38f (SSRF/file read); ^10.4 with the addressparser fixes
// of 11/2026, where display text could become a recipient (GHSA-m943-m63m-w62w,
// GHSA-85x2-q946-cp5h and others). Safe here because RetroMan only uses the
// Credentials provider; v10 needs Node 20 or newer. The matching `@auth/core`
// devDependency keeps npm from nesting that package under next-auth, which
// would break the ambient session types — see Codebook docs/coding-standards.md.

/** What caused a mail. Stored with the attempt so the history says why. */
export type MailTrigger = "test" | "passwordReset" | "invitation";

interface MailMessage {
  to: string;
  subject: string;
  text: string;
  /**
   * The HTML version. Brandbook §13 and Codebook docs/operations.md
   * "Gestaltete Mails": two versions in ONE mail, text first, so whoever
   * turns HTML off still reads a mail written on its own terms. Optional so
   * a caller that has no layout yet still sends plain text rather than
   * nothing.
   */
  html?: string;
  trigger: MailTrigger;
  /** The person who triggered it, where one did. */
  userId?: string | null;
}

// Four outcomes, not two: an interface that cannot distinguish "no server
// configured" from "sent" reports success for mail that went nowhere. "disabled"
// is the third kind of nothing: the server is set up, but the administrator
// switched the route off ("verwenden", Codebook "Benachrichtigungskanäle").
export type MailStatus = "sent" | "notConfigured" | "failed" | "disabled";

export interface MailOutcome {
  status: MailStatus;
  /**
   * The server's own words on failure — `535 5.7.8 Authentication credentials
   * invalid` tells an admin what to change, "could not send" tells them
   * nothing (Codebook docs/operations.md).
   */
  error?: string;
}

/** Keeps the attempt history from growing without bound. */
const KEEP_ATTEMPTS = 50;

/**
 * An environment variable that is set but empty, which is what a compose
 * default like ${SMTP_PORT:-} produces. `??` treats it as a value: the port
 * became Number("") === 0 and the sender address became the empty string.
 * Here an empty or blank value counts as not configured.
 */
function env(name: string): string | undefined {
  const raw = process.env[name];
  return raw && raw.trim() ? raw : undefined;
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const host = env("SMTP_HOST");
  if (!host) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port: Number(env("SMTP_PORT") ?? 587),
      secure: false,
      requireTLS: env("SMTP_USE_TLS") !== "false",
      auth: env("SMTP_USER")
        ? { user: env("SMTP_USER"), pass: env("SMTP_PASSWORD") }
        : undefined,
      // Without explicit timeouts a black-holed port leaves the request
      // hanging on nodemailer's default, which is minutes rather than seconds.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 10_000,
    });
  }
  return transporter;
}

export function mailIsConfigured(): boolean {
  return Boolean(env("SMTP_HOST"));
}

/**
 * Whether the administrator lets the app send mail ("verwenden"). A missing
 * settings row counts as on, like the column default. Read from the database on
 * every call, so the switch takes effect without a restart.
 */
export async function mailIsEnabled(): Promise<boolean> {
  const row = await prisma.appSettings.findUnique({
    where: { id: "singleton" },
    select: { mailEnabled: true },
  });
  return row?.mailEnabled ?? true;
}

/**
 * "Set up" and "in use" are two separate answers (see the notification route
 * card); a mail goes out only where both hold. Everything that offers a
 * mail-based way (password reset, invitation by mail) asks this, so with the
 * route off the app falls back to what it does without a mail server.
 */
export async function mailIsUsable(): Promise<boolean> {
  return mailIsConfigured() && (await mailIsEnabled());
}

export interface MailState {
  configured: boolean;
  host: string | null;
  port: number;
  from: string;
  requireTls: boolean;
  /** Whether credentials are set — never which, not even to an admin. */
  authConfigured: boolean;
  authUserPresent: boolean;
  authPasswordPresent: boolean;
}

/**
 * What the application tries to send with, so looking for a fault does not
 * start with a climb into the `.env`.
 */
export function mailState(): MailState {
  const host = env("SMTP_HOST") ?? null;
  return {
    configured: Boolean(host),
    host,
    port: Number(env("SMTP_PORT") ?? 587),
    from: senderAddress(),
    requireTls: env("SMTP_USE_TLS") !== "false",
    authConfigured: Boolean(env("SMTP_USER") && env("SMTP_PASSWORD")),
    authUserPresent: Boolean(env("SMTP_USER")),
    authPasswordPresent: Boolean(env("SMTP_PASSWORD")),
  };
}

function senderAddress(): string {
  return env("SMTP_FROM") ?? "RetroMan <no-reply@retroman.localhost>";
}

/** Base URL for links inside mails — falls back to the dev server. */
export function appBaseUrl(): string {
  return env("APP_BASE_URL") ?? env("NEXTAUTH_URL") ?? "http://localhost:7002";
}

/**
 * Nodemailer puts the server's reply in `response` and its own diagnosis in
 * `message`; a DNS or socket fault only has the latter. Both are kept as they
 * came, because a rewritten sentence loses the part that identifies the fault.
 */
function failureText(error: unknown): string {
  if (!(error instanceof Error)) return String(error).slice(0, 500);
  const withFields = error as Error & { response?: string; code?: string };
  const body = withFields.response?.trim() || error.message;
  const prefix = withFields.code ? `${withFields.code}: ` : "";
  return `${prefix}${body}`.slice(0, 500);
}

/**
 * Records every attempt, including the ones nobody watched. Writing the
 * history inside the sender rather than at each call site is deliberate: a
 * caller that forgets is exactly the silence this is meant to end.
 */
async function recordAttempt(message: MailMessage, outcome: MailOutcome): Promise<void> {
  try {
    await prisma.mailAttempt.create({
      data: {
        recipient: message.to,
        trigger: message.trigger,
        status: outcome.status,
        error: outcome.error ?? null,
        userId: message.userId ?? null,
      },
    });
    const overflow = await prisma.mailAttempt.findMany({
      orderBy: { createdAt: "desc" },
      skip: KEEP_ATTEMPTS,
      take: 1,
      select: { createdAt: true },
    });
    if (overflow[0]) {
      await prisma.mailAttempt.deleteMany({ where: { createdAt: { lt: overflow[0].createdAt } } });
    }
  } catch (error) {
    // The history is a diagnostic aid, never a reason to fail a mail that
    // went out, or to break a password reset.
    console.error("[mailer] could not record attempt", error);
  }
}

export async function sendMail(message: MailMessage): Promise<MailOutcome> {
  // Switched off: nothing leaves, the settings stay as they are. Recorded like
  // every other attempt, so the history says why a mail never arrived.
  if (mailIsConfigured() && !(await mailIsEnabled())) {
    const outcome: MailOutcome = { status: "disabled" };
    console.info(`[mailer] Mail route switched off — not sending to ${message.to} (${message.trigger}).`);
    await recordAttempt(message, outcome);
    return outcome;
  }

  const client = getTransporter();

  if (!client) {
    console.info(
      `[mailer] SMTP_HOST not set — logging instead of sending.\n` +
        `To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`,
    );
    const outcome: MailOutcome = { status: "notConfigured" };
    await recordAttempt(message, outcome);
    return outcome;
  }

  const from = senderAddress();
  try {
    await client.sendMail({
      from,
      replyTo: from,
      to: message.to,
      subject: message.subject,
      // text BEFORE html: nodemailer builds multipart/alternative in the
      // order given, and a reader that takes the first part has to get the
      // text one.
      text: message.text,
      ...(message.html ? { html: message.html } : {}),
    });
    const outcome: MailOutcome = { status: "sent" };
    await recordAttempt(message, outcome);
    return outcome;
  } catch (error) {
    // Never rethrow: the caller must not reveal delivery problems to the
    // browser, because that would turn the reset form into an oracle for
    // which addresses exist. The test endpoint is the one place the wording
    // is shown, and there the admin asked for it.
    const outcome: MailOutcome = { status: "failed", error: failureText(error) };
    console.error(`[mailer] Failed to send mail to ${message.to}: ${outcome.error}`);
    await recordAttempt(message, outcome);
    return outcome;
  }
}
