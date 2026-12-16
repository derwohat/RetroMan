import { notFound } from "next/navigation";
import { mailIsConfigured } from "@/lib/mailer";
import { ResetPasswordForm } from "./ResetPasswordForm";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; einladung?: string }>;
}) {
  if (!mailIsConfigured()) notFound();

  const { token, einladung } = await searchParams;
  if (!token) notFound();

  // The token is deliberately not validated here: rendering must not burn it,
  // or a mail client's link preview would consume the link before the user
  // clicks it. It is checked when the new password is submitted.
  //
  // `einladung=1` comes with the invitation link (lib/invitation.ts) and only
  // changes the words: someone who never had a password is welcomed, not asked
  // for a "new" one. It opens nothing — the token alone decides.
  return <ResetPasswordForm token={token} invitation={einladung === "1"} />;
}
