import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users table
  users: defineTable({
    // Clerk auth
    email: v.string(),
    tokenIdentifier: v.string(), // Clerk user ID for auth
    name: v.string(),
    imageUrl: v.optional(v.string()),

    // Onboarding
    hasCompletedOnboarding: v.boolean(),

    // Attendee preferences (from onboarding)
    // Slugs from lib/locations
    location: v.optional(
      v.object({
        province: v.string(),
        citySlug: v.string(),
      })
    ),
    interests: v.optional(v.array(v.string())), // Min 3 categories

    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_token", ["tokenIdentifier"]), // Primary auth lookup

  // Events table
  events: defineTable({
    title: v.string(),
    description: v.string(),
    slug: v.string(),

    // Organizer
    organizerId: v.id("users"),
    organizerName: v.string(),

    // Event details
    category: v.string(),
    tags: v.array(v.string()),

    // Date & Time
    startDate: v.number(),
    endDate: v.number(),
    timezone: v.string(),

    // Location
    locationType: v.union(v.literal("physical"), v.literal("online")),
    venue: v.optional(v.string()),
    address: v.optional(v.string()),
    country: v.string(), // ISO code, e.g. "RW"
    // Slugs from lib/locations; district narrows a city like Kigali.
    // Optional for online events.
    province: v.optional(v.string()),
    citySlug: v.optional(v.string()),
    district: v.optional(v.string()),

    // Capacity & Ticketing
    capacity: v.number(),
    ticketType: v.union(v.literal("free"), v.literal("paid")),
    ticketPrice: v.optional(v.number()), // Whole units, paid at the event
    currency: v.string(), // ISO code, e.g. "RWF"
    registrationCount: v.number(),

    // Set when the organizer cancels; the event stays visible with a notice
    cancelledAt: v.optional(v.number()),

    // Customization
    coverImage: v.optional(v.string()),
    // Photographer credit for an Unsplash cover photo
    coverImageCredit: v.optional(
      v.object({ name: v.string(), url: v.string() })
    ),
    themeColor: v.optional(v.string()),

    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organizer", ["organizerId"])
    .index("by_slug", ["slug"])
    // "Open" events (not ended yet) are found by a range on endDate.
    .index("by_end_date", ["endDate"])
    .index("by_category_end", ["category", "endDate"])
    .index("by_city_end", ["citySlug", "endDate"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["category"],
    }),

  // Registrations/Tickets
  registrations: defineTable({
    eventId: v.id("events"),
    // Unset for guests who registered without an account
    userId: v.optional(v.id("users")),

    // Attendee info
    attendeeName: v.string(),
    attendeeEmail: v.string(),
    attendeePhone: v.optional(v.string()), // +2507XXXXXXXX
    // Agreed to hear about the organizer's other events
    marketingOptIn: v.optional(v.boolean()),

    // Secret for the public ticket page /tickets/[token]
    ticketToken: v.optional(v.string()),

    // QR Code for entry
    qrCode: v.string(), // Unique ID for QR

    // Check-in
    checkedIn: v.boolean(),
    checkedInAt: v.optional(v.number()),

    // Status
    status: v.union(v.literal("confirmed"), v.literal("cancelled")),

    registeredAt: v.number(),
  })
    .index("by_event", ["eventId"])
    .index("by_user", ["userId"])
    .index("by_event_user", ["eventId", "userId"])
    .index("by_qr_code", ["qrCode"])
    .index("by_event_email", ["eventId", "attendeeEmail"])
    .index("by_email", ["attendeeEmail"])
    .index("by_ticket_token", ["ticketToken"]),

  // Meeting links for online events, kept apart from the event so that
  // queries listing events can't leak them (see events.getOnlineLink)
  onlineLinks: defineTable({
    eventId: v.id("events"),
    url: v.string(),
  }).index("by_event", ["eventId"]),

  // Outgoing email (see lib/email.ts). Rows record what was sent, and
  // failed sends are retried by emailDelivery.deliver.
  emails: defineTable({
    kind: v.string(), // e.g. "ticket", "reminder", "event-cancelled"
    to: v.string(),
    toName: v.optional(v.string()),
    subject: v.string(),
    html: v.string(),
    text: v.string(),
    // Attachments, built when sending: a calendar invite and a ticket QR
    ics: v.optional(v.string()),
    qrCode: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("sent"),
      v.literal("logged"), // no email provider configured (development)
      v.literal("failed")
    ),
    attempts: v.number(),
    lastError: v.optional(v.string()),
    sentAt: v.optional(v.number()),
  }).index("by_status", ["status"]),

  // Fixed-window counters for rate-limited actions (see lib/rateLimit.ts)
  rateLimits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index("by_key", ["key"]),
});
