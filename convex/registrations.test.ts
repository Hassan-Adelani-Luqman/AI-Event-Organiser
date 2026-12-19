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

describe("cancelRegistration", () => {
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
