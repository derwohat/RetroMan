/**
 * The label the mail history shows for what caused a send. Until 1.22.1 the
 * history knew only "test" and labelled everything else a password reset,
 * so every invitation looked like a reset nobody had asked for.
 */

export interface MailTriggerLabels {
  mailTriggerTest: string;
  mailTriggerPasswordReset: string;
  mailTriggerInvitation: string;
}

/**
 * The trigger comes from the mail log in the database. A value this version
 * does not know (a row written by a newer one) is shown as it is rather than
 * given a label that may be wrong; React escapes it like any other text.
 */
export function mailTriggerLabel(trigger: string, labels: MailTriggerLabels): string {
  switch (trigger) {
    case "test":
      return labels.mailTriggerTest;
    case "passwordReset":
      return labels.mailTriggerPasswordReset;
    case "invitation":
      return labels.mailTriggerInvitation;
    default:
      return trigger;
  }
}
