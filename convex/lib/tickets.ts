import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { queueEmail } from "./email";
import {
  describeWhere,
  eventCancelledEmail,
  eventUpdatedEmail,
  reminderEmail,
  ticketEmail,
} from "./emailTemplates";
import { eventInvite } from "./ics";

/** The app's public URL, for links in emails (SITE_URL in the Convex env). */
export function siteUrl() {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

export const ticketUrl = (token: string) => `${siteUrl()}/tickets/${token}`;
export const eventUrl = (slug: string) => `${siteUrl()}/events/${slug}`;

/** The registration's ticket link (older registrations had no token). */
async function ensureTicketToken(ctx: MutationCtx, registration: Doc<"registrations">) {
  if (registration.ticketToken) return registration.ticketToken;
  const ticketToken = crypto.randomUUID();
  await ctx.db.patch(registration._id, { ticketToken });
  return ticketToken;
}

type Attendee = {
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone?: string;
};

/**
 * Register someone for an event, or re-register them after cancelling,
 * then email their ticket. A signed-in user is matched by account, and
 * also takes over a guest registration made earlier with their email.
 */
export async function confirmRegistration(
  ctx: MutationCtx,
  {
    event,
    userId,
    attendee,
    marketingOptIn,
  }: {
    event: Doc<"events">;
    userId?: Id<"users">;
    attendee: Attendee;
    marketingOptIn: boolean;
  }
) {
  if (event.cancelledAt) throw new ConvexError("This event has been cancelled");
  if (event.endDate < Date.now()) throw new ConvexError("This event has ended");
  if (userId && event.organizerId === userId) {
    throw new ConvexError("Organizers can't register for their own event");
  }

  const byUser = userId
    ? await ctx.db
        .query("registrations")
        .withIndex("by_event_user", (q) =>
          q.eq("eventId", event._id).eq("userId", userId)
        )
        .unique()
    : null;
  const byEmail = byUser
    ? null
    : await ctx.db
        .query("registrations")
        .withIndex("by_event_email", (q) =>
          q.eq("eventId", event._id).eq("attendeeEmail", attendee.attendeeEmail)
        )
        .first();
  // A signed-in user takes over a guest registration made with their
  // email; nobody takes over another account's registration.
  const claimable =
    byEmail && (!byEmail.userId || byEmail.userId === userId) ? byEmail : null;
  const existing = byUser ?? claimable;

  if (existing?.status === "confirmed") {
    throw new ConvexError(
      userId
        ? "You are already registered for this event"
        : "This email is already registered for this event. Use Find my tickets to get your ticket link again."
    );
  }
  if (byEmail && !claimable) {
    throw new ConvexError("This email is already registered for this event");
  }
  if (event.registrationCount >= event.capacity) {
    throw new ConvexError("Event is full");
  }

  const fields = {
    ...attendee,
    marketingOptIn,
    status: "confirmed" as const,
    checkedIn: false,
    checkedInAt: undefined,
    registeredAt: Date.now(),
  };

  let registrationId: Id<"registrations">;
  if (existing) {
    // Someone who cancelled can register again: reuse their registration
    registrationId = existing._id;
    await ctx.db.patch(registrationId, { ...fields, userId: userId ?? existing.userId });
  } else {
    registrationId = await ctx.db.insert("registrations", {
      ...fields,
      eventId: event._id,
      userId,
      qrCode: crypto.randomUUID(),
      ticketToken: crypto.randomUUID(),
    });
  }
  await ctx.db.patch(event._id, { registrationCount: event.registrationCount + 1 });

  const registration = (await ctx.db.get(registrationId))!;
  const ticketToken = await ensureTicketToken(ctx, registration);
  await queueTicketEmail(ctx, event, registration, ticketToken);
  return { registrationId, ticketToken };
}

async function queueTicketEmail(
  ctx: MutationCtx,
  event: Doc<"events">,
  registration: Doc<"registrations">,
  ticketToken: string
) {
  const url = ticketUrl(ticketToken);
  await queueEmail(ctx, {
    kind: "ticket",
    to: registration.attendeeEmail,
    toName: registration.attendeeName,
    ...ticketEmail({ event, attendeeName: registration.attendeeName, ticketUrl: url }),
    ics: eventInvite({
      uid: `${registration._id}@spott`,
      title: event.title,
      description: `${event.description}\n\nYour ticket: ${url}`,
      start: event.startDate,
      end: event.endDate,
      location: describeWhere(event),
      url: eventUrl(event.slug),
    }),
    qrCode: registration.qrCode,
  });
}

/** Cancel a confirmed registration (attendee or guest link). */
export async function cancelConfirmedRegistration(
  ctx: MutationCtx,
  registration: Doc<"registrations">
) {
  if (registration.status === "cancelled") {
    throw new ConvexError("This registration is already cancelled");
  }
  if (registration.checkedIn) {
    throw new ConvexError("You've already checked in to this event");
  }
  const event = await ctx.db.get(registration.eventId);
  if (!event) throw new ConvexError("Event not found");
  if (event.endDate < Date.now()) {
    throw new ConvexError("This event has already ended");
  }

  await ctx.db.patch(registration._id, { status: "cancelled" });
  if (event.registrationCount > 0) {
    await ctx.db.patch(event._id, { registrationCount: event.registrationCount - 1 });
  }
}

/** Email everyone confirmed for an event (update, cancellation, reminder). */
export async function notifyAttendees(
  ctx: MutationCtx,
  event: Doc<"events">,
  kind: "event-updated" | "event-cancelled" | "reminder"
) {
  const registrations = await ctx.db
    .query("registrations")
    .withIndex("by_event", (q) => q.eq("eventId", event._id))
    .collect();

  for (const registration of registrations) {
    if (registration.status !== "confirmed") continue;
    const attendeeName = registration.attendeeName;
    const content =
      kind === "event-cancelled"
        ? eventCancelledEmail({ event, attendeeName })
        : (kind === "reminder" ? reminderEmail : eventUpdatedEmail)({
            event,
            attendeeName,
            ticketUrl: ticketUrl(await ensureTicketToken(ctx, registration)),
          });
    await queueEmail(ctx, {
      kind,
      to: registration.attendeeEmail,
      toName: attendeeName,
      ...content,
    });
  }
}
