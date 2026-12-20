import { getCurrentUser, getOrganizedEvent, requireUser } from "./lib/auth";
import { queueEmail } from "./lib/email";
import { describeWhen, ticketLinksEmail } from "./lib/emailTemplates";
import { consumeRateLimit } from "./lib/rateLimit";
import {
  cancelConfirmedRegistration,
  confirmRegistration,
  ticketUrl,
} from "./lib/tickets";
import { validateAttendee } from "./lib/validation";
import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";

const HOUR = 60 * 60 * 1000;

const attendeeArgs = {
  eventId: v.id("events"),
  attendeeName: v.string(),
  attendeeEmail: v.string(),
  attendeePhone: v.optional(v.string()),
  marketingOptIn: v.optional(v.boolean()),
};

// Register the signed-in user for an event; their ticket is emailed
export const registerForEvent = mutation({
  args: attendeeArgs,
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const event = await ctx.db.get(args.eventId);
    if (!event) throw new ConvexError("Event not found");

    const { registrationId } = await confirmRegistration(ctx, {
      event,
      userId: user._id,
      attendee: validateAttendee(args.attendeeName, args.attendeeEmail, args.attendeePhone),
      marketingOptIn: args.marketingOptIn ?? false,
    });
    return registrationId;
  },
});

// Register without an account. The ticket is emailed and also reachable
// at /tickets/[ticketToken]; it joins the user's account if they later
// sign up with the same (verified) email.
export const registerAsGuest = mutation({
  args: attendeeArgs,
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);
    if (!event) throw new ConvexError("Event not found");
    const attendee = validateAttendee(
      args.attendeeName,
      args.attendeeEmail,
      args.attendeePhone
    );

    // No account to hold responsible, so limit by email and by event
    await consumeRateLimit(ctx, `guest-register:${attendee.attendeeEmail}`, {
      limit: 5,
      windowMs: HOUR,
    });
    await consumeRateLimit(ctx, `guest-register-event:${event._id}`, {
      limit: 300,
      windowMs: HOUR,
    });

    const { ticketToken } = await confirmRegistration(ctx, {
      event,
      attendee,
      marketingOptIn: args.marketingOptIn ?? false,
    });
    return { ticketToken };
  },
});

// A ticket by its secret link: what the public ticket page shows
export const getTicket = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!token) return null;
    const registration = await ctx.db
      .query("registrations")
      .withIndex("by_ticket_token", (q) => q.eq("ticketToken", token))
      .unique();
    if (!registration) return null;

    const event = await ctx.db.get(registration.eventId);
    if (!event) return null;

    const canJoin =
      event.locationType === "online" &&
      registration.status === "confirmed" &&
      !event.cancelledAt;
    const link = canJoin
      ? await ctx.db
          .query("onlineLinks")
          .withIndex("by_event", (q) => q.eq("eventId", event._id))
          .unique()
      : null;

    return {
      attendeeName: registration.attendeeName,
      qrCode: registration.qrCode,
      status: registration.status,
      checkedIn: registration.checkedIn,
      event,
      onlineUrl: link?.url ?? null,
    };
  },
});

// Cancel a ticket from its secret link (for guests)
export const cancelByToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const registration = token
      ? await ctx.db
          .query("registrations")
          .withIndex("by_ticket_token", (q) => q.eq("ticketToken", token))
          .unique()
      : null;
    if (!registration) throw new ConvexError("Ticket not found");
    await cancelConfirmedRegistration(ctx, registration);
    return { success: true };
  },
});

// Email links to every upcoming ticket for an address. Always answers the
// same way, so it doesn't reveal which emails have tickets.
export const requestTicketLinks = mutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ConvexError("Please enter a valid email address");
    }
    await consumeRateLimit(ctx, `ticket-links:${email}`, {
      limit: 3,
      windowMs: HOUR,
    });

    const registrations = await ctx.db
      .query("registrations")
      .withIndex("by_email", (q) => q.eq("attendeeEmail", email))
      .collect();

    const now = Date.now();
    const tickets = [];
    for (const registration of registrations) {
      if (registration.status !== "confirmed" || !registration.ticketToken) continue;
      const event = await ctx.db.get(registration.eventId);
      if (!event || event.cancelledAt || event.endDate < now) continue;
      tickets.push({
        title: event.title,
        when: describeWhen(event),
        url: ticketUrl(registration.ticketToken),
      });
    }

    if (tickets.length > 0) {
      await queueEmail(ctx, { kind: "ticket-links", to: email, ...ticketLinksEmail(tickets) });
    }
    return { success: true };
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

// Cancel one of the signed-in user's registrations
export const cancelRegistration = mutation({
  args: { registrationId: v.id("registrations") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const registration = await ctx.db.get(args.registrationId);
    if (!registration) throw new ConvexError("Registration not found");
    if (registration.userId !== user._id) {
      throw new ConvexError("You are not authorized to cancel this registration");
    }
    await cancelConfirmedRegistration(ctx, registration);
    return { success: true };
  },
});

// Registrations for an event, for its organizer (empty for anyone else)
export const getEventRegistrations = query({
  args: { eventId: v.string() },
  handler: async (ctx, args) => {
    const event = await getOrganizedEvent(ctx, args.eventId);
    if (!event) return [];

    return await ctx.db
      .query("registrations")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .collect();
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
    if (event.cancelledAt) {
      throw new ConvexError("This event has been cancelled");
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
