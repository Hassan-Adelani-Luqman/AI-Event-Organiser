// @vitest-environment node
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { HOUR, makeEventInput } from "./test.fixtures";
import { modules } from "./test.setup";

const organizer = { name: "Olu", email: "olu@example.com", subject: "olu" };
const guest = {
  attendeeName: "Grace",
  attendeeEmail: "Grace@Example.com",
};

async function setup(eventOverrides = {}) {
  const t = convexTest(schema, modules);
  const asOrganizer = t.withIdentity(organizer);
  await asOrganizer.mutation(api.users.store, {});
  const eventId = await asOrganizer.mutation(
    api.events.createEvent,
    makeEventInput(Date.now(), { startDate: Date.now() + 72 * HOUR, endDate: Date.now() + 75 * HOUR, ...eventOverrides })
  );
  const emails = () => t.run((ctx) => ctx.db.query("emails").collect());
  return { t, asOrganizer, eventId, emails };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("guest registration", () => {
  test("registers without an account and emails the ticket", async () => {
    const { t, eventId, emails } = await setup();
    const { ticketToken } = await t.mutation(api.registrations.registerAsGuest, {
      eventId,
      ...guest,
    });

    const ticket = await t.query(api.registrations.getTicket, { token: ticketToken });
    expect(ticket).toMatchObject({ attendeeName: "Grace", status: "confirmed" });
    expect((await t.run((ctx) => ctx.db.get(eventId)))?.registrationCount).toBe(1);

    const [email] = await emails();
    expect(email).toMatchObject({ kind: "ticket", to: "grace@example.com" });
    expect(email.html).toContain(`/tickets/${ticketToken}`);
    expect(email.ics).toContain("BEGIN:VEVENT");
    expect(email.qrCode).toBe(ticket?.qrCode);
  });

  test("the same email (any case) can't register twice", async () => {
    const { t, eventId } = await setup();
    await t.mutation(api.registrations.registerAsGuest, { eventId, ...guest });
    await expect(
      t.mutation(api.registrations.registerAsGuest, {
        eventId,
        ...guest,
        attendeeEmail: "grace@example.com",
      })
    ).rejects.toThrow(/Find my tickets/);
  });

  test("a guest can cancel from the ticket link and register again", async () => {
    const { t, eventId } = await setup();
    const { ticketToken } = await t.mutation(api.registrations.registerAsGuest, {
      eventId,
      ...guest,
    });
    await t.mutation(api.registrations.cancelByToken, { token: ticketToken });
    expect((await t.query(api.registrations.getTicket, { token: ticketToken }))?.status).toBe(
      "cancelled"
    );

    const again = await t.mutation(api.registrations.registerAsGuest, { eventId, ...guest });
    expect(again.ticketToken).toBe(ticketToken);
    expect((await t.run((ctx) => ctx.db.get(eventId)))?.registrationCount).toBe(1);
  });

  test("unknown or empty ticket links find nothing", async () => {
    const { t } = await setup();
    expect(await t.query(api.registrations.getTicket, { token: "nope" })).toBeNull();
    expect(await t.query(api.registrations.getTicket, { token: "" })).toBeNull();
  });

  test("the ticket page includes the meeting link of an online event", async () => {
    const { t, eventId } = await setup({
      locationType: "online",
      province: undefined,
      citySlug: undefined,
      onlineUrl: "https://meet.example.com/x",
    });
    const { ticketToken } = await t.mutation(api.registrations.registerAsGuest, {
      eventId,
      ...guest,
    });
    expect((await t.query(api.registrations.getTicket, { token: ticketToken }))?.onlineUrl).toBe(
      "https://meet.example.com/x"
    );
  });
});

describe("find my tickets", () => {
  test("emails links to upcoming tickets, and says nothing about unknown emails", async () => {
    const { t, eventId, emails } = await setup();
    await t.mutation(api.registrations.registerAsGuest, { eventId, ...guest });

    await t.mutation(api.registrations.requestTicketLinks, { email: " GRACE@example.com " });
    await t.mutation(api.registrations.requestTicketLinks, { email: "nobody@example.com" });

    const sent = (await emails()).filter((e) => e.kind === "ticket-links");
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("grace@example.com");
    expect(sent[0].text).toContain("/tickets/");
  });

  test("is rate limited per email", async () => {
    const { t } = await setup();
    for (let i = 0; i < 3; i++) {
      await t.mutation(api.registrations.requestTicketLinks, { email: "x@example.com" });
    }
    await expect(
      t.mutation(api.registrations.requestTicketLinks, { email: "x@example.com" })
    ).rejects.toThrow(/too often/);
  });
});

describe("claiming guest tickets", () => {
  test("a verified sign-up with the same email takes over the ticket", async () => {
    const { t, eventId } = await setup();
    await t.mutation(api.registrations.registerAsGuest, { eventId, ...guest });

    const unverified = t.withIdentity({ name: "Grace", email: "grace@example.com", subject: "g1" });
    await unverified.mutation(api.users.store, {});
    expect(await unverified.query(api.registrations.getMyRegistrations, {})).toHaveLength(0);

    const verified = t.withIdentity({
      name: "Grace",
      email: "grace@example.com",
      emailVerified: true,
      subject: "g2",
    });
    await verified.mutation(api.users.store, {});
    const tickets = await verified.query(api.registrations.getMyRegistrations, {});
    expect(tickets).toHaveLength(1);
    expect(tickets[0].event?._id).toBe(eventId);
  });

  test("registering while signed in reuses a guest registration with that email", async () => {
    const { t, eventId } = await setup();
    const { ticketToken } = await t.mutation(api.registrations.registerAsGuest, {
      eventId,
      ...guest,
    });
    const token = { token: ticketToken };
    await t.mutation(api.registrations.cancelByToken, token);

    const grace = t.withIdentity({ name: "Grace", email: "grace@example.com", subject: "g" });
    await grace.mutation(api.users.store, {});
    await grace.mutation(api.registrations.registerForEvent, { eventId, ...guest });

    expect(await t.run((ctx) => ctx.db.query("registrations").collect())).toHaveLength(1);
    expect(await grace.query(api.registrations.getMyRegistrations, {})).toHaveLength(1);
  });
});

describe("attendee notices", () => {
  test("cancelling an event emails confirmed attendees", async () => {
    const { t, asOrganizer, eventId, emails } = await setup();
    await t.mutation(api.registrations.registerAsGuest, { eventId, ...guest });
    await asOrganizer.mutation(api.events.cancelEvent, { eventId });

    const notices = (await emails()).filter((e) => e.kind === "event-cancelled");
    expect(notices.map((e) => e.to)).toEqual(["grace@example.com"]);
  });

  test("changing the time emails attendees; changing the title doesn't", async () => {
    const { t, asOrganizer, eventId, emails } = await setup();
    await t.mutation(api.registrations.registerAsGuest, { eventId, ...guest });
    const event = (await t.run((ctx) => ctx.db.get(eventId)))!;
    const input = {
      ...makeEventInput(Date.now()),
      startDate: event.startDate,
      endDate: event.endDate,
    };

    await asOrganizer.mutation(api.events.updateEvent, { eventId, ...input, title: "New title here" });
    expect((await emails()).filter((e) => e.kind === "event-updated")).toHaveLength(0);

    await asOrganizer.mutation(api.events.updateEvent, {
      eventId,
      ...input,
      endDate: event.endDate + HOUR,
    });
    expect((await emails()).filter((e) => e.kind === "event-updated")).toHaveLength(1);
  });

  test("the reminder goes out only if the start time hasn't moved", async () => {
    const { t, eventId, emails } = await setup();
    await t.mutation(api.registrations.registerAsGuest, { eventId, ...guest });
    const { startDate } = (await t.run((ctx) => ctx.db.get(eventId)))!;

    await t.mutation(internal.reminders.send, { eventId, startDate: startDate - HOUR });
    expect((await emails()).filter((e) => e.kind === "reminder")).toHaveLength(0);

    await t.mutation(internal.reminders.send, { eventId, startDate });
    expect((await emails()).filter((e) => e.kind === "reminder")).toHaveLength(1);
  });

  test("creating an event schedules its reminder a day before", async () => {
    const { t, eventId } = await setup();
    const { startDate } = (await t.run((ctx) => ctx.db.get(eventId)))!;
    const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    const reminder = jobs.find((job) => job.name.includes("reminders"));
    expect(reminder?.scheduledTime).toBe(startDate - 24 * HOUR);
  });
});
