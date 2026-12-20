import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery } from "./_generated/server";

export const MAX_ATTEMPTS = 3;

export const get = internalQuery({
  args: { emailId: v.id("emails") },
  handler: (ctx, { emailId }) => ctx.db.get(emailId),
});

export const markDelivered = internalMutation({
  args: {
    emailId: v.id("emails"),
    status: v.union(v.literal("sent"), v.literal("logged")),
  },
  handler: async (ctx, { emailId, status }) => {
    const email = await ctx.db.get(emailId);
    if (!email) return;
    await ctx.db.patch(emailId, {
      status,
      attempts: email.attempts + 1,
      sentAt: Date.now(),
      lastError: undefined,
    });
  },
});

// Record a failed attempt and retry with backoff (1, then 5 minutes)
export const markFailed = internalMutation({
  args: { emailId: v.id("emails"), error: v.string() },
  handler: async (ctx, { emailId, error }) => {
    const email = await ctx.db.get(emailId);
    if (!email) return;
    const attempts = email.attempts + 1;
    const giveUp = attempts >= MAX_ATTEMPTS;

    await ctx.db.patch(emailId, {
      status: giveUp ? "failed" : "pending",
      attempts,
      lastError: error.slice(0, 500),
    });
    if (!giveUp) {
      const delayMs = (attempts === 1 ? 1 : 5) * 60 * 1000;
      await ctx.scheduler.runAfter(delayMs, internal.emailDelivery.deliver, {
        emailId,
      });
    }
  },
});
