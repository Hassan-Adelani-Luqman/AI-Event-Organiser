import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { getCurrentUser } from "./lib/auth";

// How many upcoming events we read when ranking or counting in memory.
// Keeps every explore query bounded however many events exist.
const SCAN_LIMIT = 500;

/**
 * Events that haven't ended (so in-progress ones count) and weren't
 * cancelled, soonest first.
 */
function openEvents(ctx: QueryCtx, now: number) {
  return ctx.db
    .query("events")
    .withIndex("by_end_date", (q) => q.gte("endDate", now))
    .filter((q) => q.eq(q.field("cancelledAt"), undefined));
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

// Open events in a city, soonest first
export const getEventsByCity = query({
  args: {
    citySlug: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("events")
      .withIndex("by_city_end", (q) =>
        q.eq("citySlug", args.citySlug).gte("endDate", Date.now())
      )
      .filter((q) => q.eq(q.field("cancelledAt"), undefined))
      .take(args.limit ?? 4);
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
      .filter((q) => q.eq(q.field("cancelledAt"), undefined))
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

// Open events in the signed-in user's chosen interests, soonest first
// (empty when signed out or before onboarding)
export const getForYou = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const interests = user?.interests ?? [];
    if (!user || interests.length === 0) return [];

    const limit = args.limit ?? 8;
    const now = Date.now();
    const perCategory = await Promise.all(
      interests.map((category) =>
        ctx.db
          .query("events")
          .withIndex("by_category_end", (q) =>
            q.eq("category", category).gte("endDate", now)
          )
          .filter((q) => q.eq(q.field("cancelledAt"), undefined))
          .take(limit)
      )
    );

    return perCategory
      .flat()
      .filter((event) => event.organizerId !== user._id)
      .sort((a, b) => a.startDate - b.startDate)
      .slice(0, limit);
  },
});

// Open events for the sitemap
export const getSitemapEvents = query({
  args: {},
  handler: async (ctx) => {
    const events = await openEvents(ctx, Date.now()).take(SCAN_LIMIT);
    return events.map((event) => ({ slug: event.slug, updatedAt: event.updatedAt }));
  },
});
