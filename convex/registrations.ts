import { getCurrentUser, requireUser } from "./lib/auth";
import { validateAttendee } from "./lib/validation";
import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";

// The ticket code encoded in the QR. A random UUID can't be guessed from
// the time of registration, unlike the old timestamp-based codes.
function generateQRCode() {
  return crypto.randomUUID();
}

// Register for an event
export const registerForEvent = mutation({
  args: {
    eventId: v.id("events"),
    attendeeName: v.string(),
    attendeeEmail: v.string(),
    attendeePhone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const event = await ctx.db.get(args.eventId);
    if (!event) {
      throw new ConvexError("Event not found");
    }
    if (event.endDate < Date.now()) {
      throw new ConvexError("This event has ended");
    }
    if (event.organizerId === user._id) {
      throw new ConvexError("Organizers can't register for their own event");
    }
    const attendee = validateAttendee(
      args.attendeeName,
      args.attendeeEmail,
      args.attendeePhone
    );

    // Check if user already registered
    const existingRegistration = await ctx.db
      .query("registrations")
      .withIndex("by_event_user", (q) =>
        q.eq("eventId", args.eventId).eq("userId", user._id)
      )
      .unique();

    if (existingRegistration?.status === "confirmed") {
      throw new ConvexError("You are already registered for this event");
    }

    if (event.registrationCount >= event.capacity) {
      throw new ConvexError("Event is full");
    }

    // Someone who cancelled can register again: reuse their registration.
    if (existingRegistration) {
      await ctx.db.patch(existingRegistration._id, {
        ...attendee,
        status: "confirmed",
        checkedIn: false,
        checkedInAt: undefined,
        registeredAt: Date.now(),
      });
      await ctx.db.patch(args.eventId, {
        registrationCount: event.registrationCount + 1,
      });
      return existingRegistration._id;
    }

    // Create registration
    const qrCode = generateQRCode();
    const registrationId = await ctx.db.insert("registrations", {
      eventId: args.eventId,
      userId: user._id,
      ...attendee,
      qrCode: qrCode,
      checkedIn: false,
      status: "confirmed",
      registeredAt: Date.now(),
    });

    // Update event registration count
    await ctx.db.patch(args.eventId, {
      registrationCount: event.registrationCount + 1,
    });

    return registrationId;
  },
});

// Check if user is registered for an event
export const checkRegistration = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) return null;

    const registration = await ctx.db
      .query("registrations")
      .withIndex("by_event_user", (q) =>
        q.eq("eventId", args.eventId).eq("userId", user._id)
      )
      .unique();

    return registration;
  },
});

// Get user's registrations (tickets)
export const getMyRegistrations = query({
  args: {},
  handler: async (ctx) => {
    // Empty while signed out (including before the client's auth is ready)
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const registrations = await ctx.db
      .query("registrations")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();

    // Fetch event details for each registration
    const registrationsWithEvents = await Promise.all(
      registrations.map(async (reg) => {
        const event = await ctx.db.get(reg.eventId);
        return {
          ...reg,
          event,
        };
      })
    );

    return registrationsWithEvents;
  },
});

// Cancel registration
export const cancelRegistration = mutation({
  args: { registrationId: v.id("registrations") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const registration = await ctx.db.get(args.registrationId);
    if (!registration) {
      throw new ConvexError("Registration not found");
    }

    // Check if user owns this registration
    if (registration.userId !== user._id) {
      throw new ConvexError("You are not authorized to cancel this registration");
    }

    if (registration.status === "cancelled") {
      throw new ConvexError("This registration is already cancelled");
    }
    if (registration.checkedIn) {
      throw new ConvexError("You've already checked in to this event");
    }

    const event = await ctx.db.get(registration.eventId);
    if (!event) {
      throw new ConvexError("Event not found");
    }
    if (event.endDate < Date.now()) {
      throw new ConvexError("This event has already ended");
    }

    // Update registration status
    await ctx.db.patch(args.registrationId, {
      status: "cancelled",
    });

    // Decrement event registration count
    if (event.registrationCount > 0) {
      await ctx.db.patch(registration.eventId, {
        registrationCount: event.registrationCount - 1,
      });
    }

    return { success: true };
  },
});

// Get registrations for an event (for organizers)
export const getEventRegistrations = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const event = await ctx.db.get(args.eventId);
    if (!event) {
      throw new ConvexError("Event not found");
    }

    // Check if user is the organizer
    if (event.organizerId !== user._id) {
      throw new ConvexError("You are not authorized to view registrations");
    }

    const registrations = await ctx.db
      .query("registrations")
      .withIndex("by_event", (q) => q.eq("eventId", args.eventId))
      .collect();

    return registrations;
  },
});

// Check in an attendee by their ticket's QR code, at a given event
export const checkInAttendee = mutation({
  args: { eventId: v.id("events"), qrCode: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const event = await ctx.db.get(args.eventId);
    if (!event) {
      throw new ConvexError("Event not found");
    }

    // Check the organizer first, so others learn nothing about tickets
    if (event.organizerId !== user._id) {
      throw new ConvexError("You are not authorized to check in attendees");
    }

    const registration = await ctx.db
      .query("registrations")
      .withIndex("by_qr_code", (q) => q.eq("qrCode", args.qrCode.trim()))
      .unique();

    if (!registration) {
      throw new ConvexError("Invalid ticket");
    }

    if (registration.eventId !== args.eventId) {
      throw new ConvexError("This ticket is for a different event");
    }

    if (registration.status === "cancelled") {
      throw new ConvexError("This ticket was cancelled");
    }

    // Check if already checked in
    if (registration.checkedIn) {
      return {
        success: false,
        message: "Already checked in",
        registration,
      };
    }

    // Check in
    await ctx.db.patch(registration._id, {
      checkedIn: true,
      checkedInAt: Date.now(),
    });

    return {
      success: true,
      message: "Check-in successful",
      registration: {
        ...registration,
        checkedIn: true,
        checkedInAt: Date.now(),
      },
    };
  },
});
