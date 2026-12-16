import { appBaseUrl, sendMail, type MailOutcome } from "@/lib/mailer";
import { createResetToken, INVITE_TTL_MS, revokeOpenTokens } from "@/lib/passwordReset";
import { htmlText, renderMailHtml, renderMailText, type MailContent } from "@/lib/mail/layout";
import { translations } from "@/lib/i18n";

/**
 * The invitation mail, shared by creating an account and sending the
 * invitation again (Codebook docs/operations.md, "Die Einladung ist ein Link,
 * kein Passwort"). One place builds and sends it, so the second way in cannot
 * drift from the first.
 */

export interface Invitee {
  id: string;
  username: string;
  name: string;
  email: string;
}

/**
 * The link lands on the same form as a password reset. `einladung=1` only
 * changes the words there ("Willkommen" instead of "Neues Passwort"); it opens
 * nothing. Whether the token is valid is decided by the token alone, and only
 * when the form is sent. RetroMan has no purpose column on the token, the
 * deviation from point 2 noted in the Codebook (as in ImmoMan).
 */
export function invitationLink(token: string): string {
  return `${appBaseUrl()}/reset-password?token=${encodeURIComponent(token)}&einladung=1`;
}

function invitationMail(invitee: Invitee, link: string): MailContent {
  const t = translations.de.auth;
  return {
    preview: t.inviteMailPreview,
    heading: t.inviteMailHeading,
    paragraphs: [
      htmlText("<strong>{greeting}</strong>", {
        greeting: t.inviteMailGreeting.replace("{name}", invitee.name),
      }),
      t.inviteMailIntro,
    ],
    facts: [
      { label: t.inviteMailUsernameLabel, value: invitee.username, mono: true },
      { label: t.inviteMailValidityLabel, value: t.inviteMailValidityValue },
    ],
    button: { label: t.inviteMailButton, url: link },
    note: t.inviteMailNote,
  };
}

/**
 * Issues a fresh seven-day link and mails it.
 *
 * Issuing withdraws every older link of the account first (point 5): a
 * forwarded old invitation must not open the account any more. If the mail
 * does not go out, the new link is withdrawn as well — nobody holds it, and
 * the user list would otherwise call an invitation open that never arrived.
 *
 * @param actingUserId the admin who sent it, for the mail log
 */
export async function sendInvitation(invitee: Invitee, actingUserId: string | null): Promise<MailOutcome> {
  const token = await createResetToken(invitee.id, INVITE_TTL_MS);
  const content = invitationMail(invitee, invitationLink(token));
  const t = translations.de.auth;

  const outcome = await sendMail({
    to: invitee.email,
    subject: t.inviteMailSubject,
    text: renderMailText(content),
    html: renderMailHtml(content),
    trigger: "invitation",
    userId: actingUserId,
  });

  if (outcome.status !== "sent") {
    await revokeOpenTokens(invitee.id);
  }
  return outcome;
}
