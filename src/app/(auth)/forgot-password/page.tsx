import { notFound } from "next/navigation";
import { mailIsUsable } from "@/lib/mailer";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

// Without a mail server (or with the route switched off) the flow cannot deliver anything, so the page does not
// exist rather than offering a form that silently does nothing.
export default async function ForgotPasswordPage() {
  if (!(await mailIsUsable())) notFound();
  return <ForgotPasswordForm />;
}
