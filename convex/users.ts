import { getCurrentUser as loadCurrentUser, requireUser } from "./lib/auth";
import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { isCategoryId } from "./lib/constants";
import type { Doc } from "./_generated/dataModel";

// Store or update user from Clerk
export const store = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Called storeUser without authentication present");
    }

    // Check if we've already stored this identity before
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();

    if (user !== null) {
      // If we've seen this identity before but details changed, update them
      const updates: Partial<Doc<"users">> = {};
      if (user.name !== identity.name) {
        updates.name = identity.name ?? "Anonymous";
      }
      if (user.email !== identity.email) {
        updates.email = identity.email ?? "";
      }
      if (user.imageUrl !== identity.pictureUrl) {
        updates.imageUrl = identity.pictureUrl;
      }

      if (Object.keys(updates).length > 0) {
        updates.updatedAt = Date.now();
        await ctx.db.patch(user._id, updates);
      }

      return user._id;
    }

    // If it's a new identity, create a new user with defaults
    return await ctx.db.insert("users", {
      email: identity.email ?? "",
      tokenIdentifier: identity.tokenIdentifier,
      name: identity.name ?? "Anonymous",
      imageUrl: identity.pictureUrl,
      hasCompletedOnboarding: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// The signed-in user, or null when signed out or not stored yet. Right
// after sign-up this runs before `store` has created the user, so it must
// not throw: the client re-runs it once the user exists.
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return await loadCurrentUser(ctx);
  },
});

const MIN_INTERESTS = 3;

// Complete onboarding (attendee preferences)
export const completeOnboarding = mutation({
  args: {
    location: v.object({
      city: v.string(),
      state: v.optional(v.string()), // Added state field
      country: v.string(),
    }),
    interests: v.array(v.string()), // Min 3 categories
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const interests = [...new Set(args.interests)];
    if (interests.length < MIN_INTERESTS || !interests.every(isCategoryId)) {
      throw new ConvexError(
        `Choose at least ${MIN_INTERESTS} interests from the list`
      );
    }
    const city = args.location.city.trim();
    const country = args.location.country.trim();
    if (!city || !country) {
      throw new ConvexError("Please choose your city");
    }

    await ctx.db.patch(user._id, {
      location: {
        city,
        state: args.location.state?.trim() || undefined,
        country,
      },
      interests,
      hasCompletedOnboarding: true,
      updatedAt: Date.now(),
    });

    return user._id;
  },
});
