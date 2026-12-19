import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

// How many upcoming events we read when ranking or counting in memory.
// Keeps every explore query bounded however many events exist.
const SCAN_LIMIT = 500;

/** Events that haven't ended yet (so in-progress ones count), soonest first. */
function openEvents(ctx: QueryCtx, now: number) {
  return ctx.db
    .query("events")
    .withIndex("by_end_date", (q) => q.gte("endDate", now));
}

function byPopularity(a: Doc<"events">, b: Doc<"events">) {
  return (
    b.registrationCount - a.registrationCount || a.startDate - b.startDate
  );
}

async function rankedByPopularity(ctx: QueryCtx) {
  const events = await openEvents(ctx, Date.now()).take(SCAN_LIMIT);
  return events.sort(byPopularity);
}

// The most popular open events, for the explore carousel
export const getFeaturedEvents = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const ranked = await rankedByPopularity(ctx);
    return ranked.slice(0, args.limit ?? 3);
  },
});

// Popular open events. Pass the number of featured events as `offset` so
// this list continues where the carousel stops instead of repeating it.
export const getPopularEvents = query({
  args: { limit: v.optional(v.number()), offset: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const ranked = await rankedByPopularity(ctx);
    const offset = args.offset ?? 0;
    return ranked.slice(offset, offset + (args.limit ?? 6));
  },
});

// Open events in a city (matching the state too when given)
export const getEventsByLocation = query({
  args: {
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const city = args.city?.toLowerCase();
    const state = args.state?.toLowerCase();

    const events = await openEvents(ctx, Date.now()).take(SCAN_LIMIT);
    return events
      .filter(
        (e) =>
          (!city || e.city.toLowerCase() === city) &&
          (!state || e.state?.toLowerCase() === state)
      )
      .slice(0, args.limit ?? 4);
  },
});

// Open events in a category, soonest first
export const getEventsByCategory = query({
  args: {
    category: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("events")
      .withIndex("by_category_end", (q) =>
        q.eq("category", args.category).gte("endDate", Date.now())
      )
      .take(args.limit ?? 12);
  },
});

// Number of open events in each category
export const getCategoryCounts = query({
  args: {},
  handler: async (ctx) => {
    const events = await openEvents(ctx, Date.now()).take(SCAN_LIMIT);

    const counts: Record<string, number> = {};
    for (const event of events) {
      counts[event.category] = (counts[event.category] ?? 0) + 1;
    }
    return counts;
  },
});
