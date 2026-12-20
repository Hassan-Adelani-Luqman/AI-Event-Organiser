import { internal } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";

export type OutgoingEmail = {
  kind: string;
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text: string;
  /** An iCalendar file to attach as invite.ics */
  ics?: string;
  /** A ticket code to attach as a QR image */
  qrCode?: string;
};

/**
 * Queue an email from a mutation. It's stored, then sent by an action as
 * soon as the mutation commits, so nothing is sent if the mutation fails.
 */
export async function queueEmail(ctx: MutationCtx, email: OutgoingEmail) {
  const emailId = await ctx.db.insert("emails", {
    ...email,
    status: "pending",
    attempts: 0,
  });
  await ctx.scheduler.runAfter(0, internal.emailDelivery.deliver, { emailId });
  return emailId;
}

/** Parse EMAIL_FROM ("Spott <tickets@example.com>") into name and email. */
export function parseSender(from: string): { name: string; email: string } {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  if (match) return { name: match[1] || "Spott", email: match[2].trim() };
  return { name: "Spott", email: from.trim() };
}

/** The body Brevo's transactional email API expects. */
export function brevoRequest(
  sender: { name: string; email: string },
  email: Pick<OutgoingEmail, "to" | "toName" | "subject" | "html" | "text">,
  attachments: { name: string; content: string }[]
) {
  return {
    sender,
    to: [{ email: email.to, ...(email.toName ? { name: email.toName } : {}) }],
    subject: email.subject,
    htmlContent: email.html,
    textContent: email.text,
    ...(attachments.length > 0 ? { attachment: attachments } : {}),
  };
}
