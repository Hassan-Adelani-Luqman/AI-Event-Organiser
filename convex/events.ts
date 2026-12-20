import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser, requireUser } from "./lib/auth";
import { REGION } from "./lib/region";
import { eventInputFields, validateEventInput } from "./lib/validation";

function slugify(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  return `${base || "event"}-${Date.now()}`;
}

// Create a new event
export const createEvent = mutation({
  args: eventInputFields,
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const now = Date.now();
    const input = validateEventInput(args, { now });

    return await ctx.db.insert("events", {
      ...input,
      country: REGION.countryCode,
      currency: REGION.currency,
      slug: slugify(input.title),
      organizerId: user._id,
      organizerName: user.name,
      registrationCount: 0,
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Update an event's details (organizer only). The slug stays the same so
// shared links keep working.
export const updateEvent = mutation({
  args: { eventId: v.id("events"), ...eventInputFields },
  handler: async (ctx, { eventId, ...args }) => {
    const user = await requireUser(ctx);

    const event = await ctx.db.get(eventId);
    if (!event) throw new ConvexError("Event not found");
    if (event.organizerId !== user._id) {
      throw new ConvexError("You are not authorized to edit this event");
    }

    const input = validateEventInput(args, {
      // An event that has already started may keep its start time.
      allowPastStart: args.startDate === event.startDate,
    });

    if (input.capacity < event.registrationCount) {
      throw new ConvexError(
        `Capacity can't be lower than the ${event.registrationCount} people already registered`
      );
    }

    // Optional fields left blank are undefined, which patch removes.
    await ctx.db.patch(eventId, { ...input, updatedAt: Date.now() });
    return eventId;
  },
});

// Get event by slug
export const getEventBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("events")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
  },
});

// Events organised by the signed-in user (empty when signed out)
export const getMyEvents = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    return await ctx.db
      .query("events")
      .withIndex("by_organizer", (q) => q.eq("organizerId", user._id))
      .order("desc")
      .collect();
  },
});

// Delete event
export const deleteEvent = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const event = await ctx.db.get(args.eventId);
    if (!event) {
      throw new ConvexError("Event not found");
    }

    // Check if user is the organizer
    if (event.organizerId !== user._id) {
      throw new ConvexError("You are not authorized to delete this event");
    }

    // Delete all registrations for this event
    const registrations = await ctx.db
      .query("registrations")
      .withIndex("by_event", (q) => q.eq("eventId", args.eventId))
      .collect();

    for (const registration of registrations) {
      await ctx.db.delete(registration._id);
    }

    // Delete the event
    await ctx.db.delete(args.eventId);

    return { success: true };
  },
});
