import { getOrganizedEvent } from "./lib/auth";
import { query } from "./_generated/server";
import { v } from "convex/values";

// Get event with detailed stats for dashboard
export const getEventDashboard = query({
  // A string, not v.id: a mistyped URL should give a 404, not an error
  args: { eventId: v.string() },
  handler: async (ctx, args) => {
    const event = await getOrganizedEvent(ctx, args.eventId);
    if (!event) return null;
    const eventId = event._id;

    // Get all registrations
    const registrations = await ctx.db
      .query("registrations")
      .withIndex("by_event", (q) => q.eq("eventId", eventId))
      .collect();

    // Calculate stats
    const totalRegistrations = registrations.filter(
      (r) => r.status === "confirmed"
    ).length;
    const checkedInCount = registrations.filter(
      (r) => r.checkedIn && r.status === "confirmed"
    ).length;
    const pendingCount = totalRegistrations - checkedInCount;

    // Money is paid at the door: what to expect from everyone registered,
    // and what's been collected from those checked in so far.
    const price = event.ticketType === "paid" ? (event.ticketPrice ?? 0) : 0;
    const expectedRevenue = totalRegistrations * price;
    const collectedRevenue = checkedInCount * price;

    // Calculate check-in rate
    const checkInRate =
      totalRegistrations > 0
        ? Math.round((checkedInCount / totalRegistrations) * 100)
        : 0;

    return {
      event,
      stats: {
        totalRegistrations,
        checkedInCount,
        pendingCount,
        capacity: event.capacity,
        checkInRate,
        expectedRevenue,
        collectedRevenue,
      },
    };
  },
});
