import { query } from "./_generated/server";
import { v } from "convex/values";

// Search open events by title, optionally within a category
export const searchEvents = query({
  args: {
    query: v.string(),
    category: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const text = args.query.trim();
    if (text.length < 2) {
      return [];
    }
    const category = args.category;

    return await ctx.db
      .query("events")
      .withSearchIndex("search_title", (q) =>
        category
          ? q.search("title", text).eq("category", category)
          : q.search("title", text)
      )
      .filter((q) =>
        q.and(
          q.gte(q.field("endDate"), Date.now()),
          q.eq(q.field("cancelledAt"), undefined)
        )
      )
      .take(Math.min(args.limit ?? 5, 50));
  },
});
