import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";
import { makeEventInput } from "./test.fixtures";
import { modules } from "./test.setup";

const organizer = { name: "Olu", email: "olu@example.com", subject: "olu" };
const attendee = { name: "Ada", email: "ada@example.com", subject: "ada" };

async function setup(eventOverrides = {}) {
  const t = convexTest(schema, modules);
  const asOrganizer = t.withIdentity(organizer);
  const asAttendee = t.withIdentity(attendee);
  await asOrganizer.mutation(api.users.store, {});
  await asAttendee.mutation(api.users.store, {});
  const eventId = await asOrganizer.mutation(
    api.events.createEvent,
    makeEventInput(Date.now(), eventOverrides)
  );
  const register = () =>
    asAttendee.mutation(api.registrations.registerForEvent, {
      eventId,
      attendeeName: "Ada",
      attendeeEmail: "ada@example.com",
    });
  const registrationCount = async () =>
    (await t.run((ctx) => ctx.db.get(eventId)))?.registrationCount;
  return { t, asOrganizer, asAttendee, eventId, register, registrationCount };
}

describe("registerForEvent", () => {
  test("registers once and counts the registration", async () => {
    const { register, registrationCount } = await setup();
    await register();
    expect(await registrationCount()).toBe(1);
    await expect(register()).rejects.toThrow(/already registered/);
  });

  test("gives each ticket an unguessable code", async () => {
    const { t, register } = await setup();
    const registrationId = await register();
    const registration = await t.run((ctx) => ctx.db.get(registrationId));
    expect(registration?.qrCode).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });

  test("lets someone register again after cancelling", async () => {
    const { asAttendee, register, registrationCount } = await setup();
    const registrationId = await register();
    await asAttendee.mutation(api.registrations.cancelRegistration, {
      registrationId,
    });
    expect(await registrationCount()).toBe(0);

    const again = await register();
    expect(again).toEqual(registrationId);
    expect(await registrationCount()).toBe(1);
  });

  test("rejects registrations once the event is full", async () => {
    const { t, register } = await setup({ capacity: 1 });
    const other = t.withIdentity({ name: "Bo", email: "bo@example.com", subject: "bo" });
    await other.mutation(api.users.store, {});
    await register();
    const eventId = (await t.run((ctx) => ctx.db.query("events").first()))!._id;
    await expect(
      other.mutation(api.registrations.registerForEvent, {
        eventId,
        attendeeName: "Bo",
        attendeeEmail: "bo@example.com",
      })
    ).rejects.toThrow(/full/);
  });
});

describe("registration rules", () => {
  test("rejects events that have ended", async () => {
    const { t, eventId, register } = await setup();
    await t.run((ctx) =>
      ctx.db.patch(eventId, { startDate: Date.now() - 7200_000, endDate: Date.now() - 3600_000 })
    );
    await expect(register()).rejects.toThrow(/ended/);
  });

  test("organizers can't register for their own event", async () => {
    const { asOrganizer, eventId } = await setup();
    await expect(
      asOrganizer.mutation(api.registrations.registerForEvent, {
        eventId,
        attendeeName: "Olu",
        attendeeEmail: "olu@example.com",
      })
    ).rejects.toThrow(/own event/);
  });

  test("validates attendee details", async () => {
    const { asAttendee, eventId } = await setup();
    await expect(
      asAttendee.mutation(api.registrations.registerForEvent, {
        eventId,
        attendeeName: "Ada",
        attendeeEmail: "nope",
      })
    ).rejects.toThrow(/valid email/);
  });

  test("signed-out users get no tickets instead of an error", async () => {
    const { t } = await setup();
    expect(await t.query(api.registrations.getMyRegistrations, {})).toEqual([]);
  });
});

describe("cancelRegistration", () => {
  test("can't cancel after checking in", async () => {
    const { asOrganizer, asAttendee, eventId, register, t } = await setup();
    const registrationId = await register();
    const { qrCode } = (await t.run((ctx) => ctx.db.get(registrationId)))!;
    await asOrganizer.mutation(api.registrations.checkInAttendee, { eventId, qrCode });
    await expect(
      asAttendee.mutation(api.registrations.cancelRegistration, { registrationId })
    ).rejects.toThrow(/checked in/);
  });

  test("can't cancel twice", async () => {
    const { asAttendee, register, registrationCount } = await setup();
    const registrationId: Id<"registrations"> = await register();
    await asAttendee.mutation(api.registrations.cancelRegistration, {
      registrationId,
    });
    await expect(
      asAttendee.mutation(api.registrations.cancelRegistration, {
        registrationId,
      })
    ).rejects.toThrow(/already cancelled/);
    expect(await registrationCount()).toBe(0);
  });

  test("only the attendee can cancel", async () => {
    const { asOrganizer, register } = await setup();
    const registrationId = await register();
    await expect(
      asOrganizer.mutation(api.registrations.cancelRegistration, {
        registrationId,
      })
    ).rejects.toThrow(/not authorized/);
  });
});

describe("checkInAttendee", () => {
  async function ticket() {
    const ctx = await setup();
    const registrationId = await ctx.register();
    const registration = await ctx.t.run((db) => db.db.get(registrationId));
    return { ...ctx, registrationId, qrCode: registration!.qrCode };
  }

  test("checks in a confirmed ticket once", async () => {
    const { asOrganizer, eventId, qrCode } = await ticket();
    const first = await asOrganizer.mutation(api.registrations.checkInAttendee, {
      eventId,
      qrCode,
    });
    expect(first.success).toBe(true);

    const second = await asOrganizer.mutation(api.registrations.checkInAttendee, {
      eventId,
      qrCode,
    });
    expect(second).toMatchObject({ success: false, message: "Already checked in" });
  });

  test("rejects a cancelled ticket", async () => {
    const { asOrganizer, asAttendee, eventId, qrCode, registrationId } =
      await ticket();
    await asAttendee.mutation(api.registrations.cancelRegistration, {
      registrationId,
    });
    await expect(
      asOrganizer.mutation(api.registrations.checkInAttendee, { eventId, qrCode })
    ).rejects.toThrow(/cancelled/);
  });

  test("rejects a ticket for a different event", async () => {
    const { asOrganizer, qrCode } = await ticket();
    const otherEventId = await asOrganizer.mutation(
      api.events.createEvent,
      makeEventInput(Date.now(), { title: "Another Kigali Event" })
    );
    await expect(
      asOrganizer.mutation(api.registrations.checkInAttendee, {
        eventId: otherEventId,
        qrCode,
      })
    ).rejects.toThrow(/different event/);
  });

  test("only the organizer can check people in", async () => {
    const { asAttendee, eventId, qrCode } = await ticket();
    await expect(
      asAttendee.mutation(api.registrations.checkInAttendee, { eventId, qrCode })
    ).rejects.toThrow(/not authorized/);
  });
});
