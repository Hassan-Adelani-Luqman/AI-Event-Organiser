"use node";

import { v } from "convex/values";
import QRCode from "qrcode";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { brevoRequest, parseSender } from "./lib/email";

// Sends one queued email through Brevo. Without BREVO_API_KEY (local
// development) it logs the email instead of sending it.
export const deliver = internalAction({
  args: { emailId: v.id("emails") },
  handler: async (ctx, { emailId }) => {
    const email = await ctx.runQuery(internal.emails.get, { emailId });
    if (!email || email.status !== "pending") return;

    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) {
      console.log(
        `[email not sent: no BREVO_API_KEY] ${email.kind} to ${email.to}: ${email.subject}`
      );
      await ctx.runMutation(internal.emails.markDelivered, {
        emailId,
        status: "logged",
      });
      return;
    }

    try {
      const attachments: { name: string; content: string }[] = [];
      if (email.ics) {
        attachments.push({
          name: "invite.ics",
          content: Buffer.from(email.ics).toString("base64"),
        });
      }
      if (email.qrCode) {
        const png = await QRCode.toBuffer(email.qrCode, {
          errorCorrectionLevel: "H",
          width: 400,
          margin: 2,
        });
        attachments.push({ name: "ticket-qr.png", content: png.toString("base64") });
      }

      const sender = parseSender(process.env.EMAIL_FROM ?? "Spott <no-reply@example.com>");
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(brevoRequest(sender, email, attachments)),
      });
      if (!response.ok) {
        throw new Error(`Brevo responded ${response.status}: ${await response.text()}`);
      }
      await ctx.runMutation(internal.emails.markDelivered, { emailId, status: "sent" });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Sending email ${emailId} failed: ${message}`);
      await ctx.runMutation(internal.emails.markFailed, { emailId, error: message });
    }
  },
});
