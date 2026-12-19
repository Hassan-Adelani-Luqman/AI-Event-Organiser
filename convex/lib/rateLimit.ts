import { ConvexError } from "convex/values";
import type { MutationCtx } from "../_generated/server";

/**
 * A fixed-window rate limit: allow `limit` calls per `windowMs` for a key
 * such as "ai-generate:<user>". Throws a ConvexError once the limit is hit.
 * Mutations are transactional, so concurrent calls can't both slip through.
 */
export async function consumeRateLimit(
  ctx: MutationCtx,
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number }
) {
  const now = Date.now();
  const existing = await ctx.db
    .query("rateLimits")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();

  if (!existing) {
    await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
    return;
  }
  if (now - existing.windowStart >= windowMs) {
    await ctx.db.patch(existing._id, { windowStart: now, count: 1 });
    return;
  }
  if (existing.count >= limit) {
    const minutes = Math.ceil((existing.windowStart + windowMs - now) / 60_000);
    throw new ConvexError(
      `You've done that too often. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`
    );
  }
  await ctx.db.patch(existing._id, { count: existing.count + 1 });
}
