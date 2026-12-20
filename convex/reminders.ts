import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { notifyAttendees } from "./lib/tickets";

const REMIND_BEFORE_MS = 24 * 60 * 60 * 1000;

/**
 * Schedule the reminder email for an event's start time. If the event
 * moves, a new reminder is scheduled and the old one finds the start time
 * changed and does nothing.
 */
export async function scheduleReminder(ctx: MutationCtx, event: Doc<"events">) {
  const at = event.startDate - REMIND_BEFORE_MS;
  if (at <= Date.now()) return; // starts within a day: no reminder
  await ctx.scheduler.runAt(at, internal.reminders.send, {
    eventId: event._id,
    startDate: event.startDate,
  });
}

export const send = internalMutation({
  args: { eventId: v.id("events"), startDate: v.number() },
  handler: async (ctx, { eventId, startDate }) => {
    const event = await ctx.db.get(eventId);
    if (!event || event.cancelledAt || event.startDate !== startDate) return;
    await notifyAttendees(ctx, event, "reminder");
  },
});
