import { ConvexError } from "convex/values";
import type { QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";

/**
 * The signed-in user's document, or null when nobody is signed in or the
 * user hasn't been stored yet (the first moments after sign-up).
 * Accepts a mutation context too, since it is a superset of QueryCtx.
 */
export async function getCurrentUser(
  ctx: QueryCtx
): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;

  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) =>
      q.eq("tokenIdentifier", identity.tokenIdentifier)
    )
    .unique();
}

/** Like getCurrentUser, but throws when there is no stored, signed-in user. */
export async function requireUser(ctx: QueryCtx): Promise<Doc<"users">> {
  const user = await getCurrentUser(ctx);
  if (!user) {
    throw new ConvexError("Unauthenticated");
  }
  return user;
}

/**
 * The event with this id if the signed-in user organizes it, else null
 * (also for malformed ids), so callers can show "not found" either way.
 */
export async function getOrganizedEvent(
  ctx: QueryCtx,
  eventId: string
): Promise<Doc<"events"> | null> {
  const user = await getCurrentUser(ctx);
  const id = ctx.db.normalizeId("events", eventId);
  if (!user || !id) return null;

  const event = await ctx.db.get(id);
  return event && event.organizerId === user._id ? event : null;
}
