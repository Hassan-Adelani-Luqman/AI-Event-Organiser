import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { makeEventInput } from "./test.fixtures";
import { modules } from "./test.setup";

const organizer = { name: "Olu", email: "olu@example.com", subject: "olu" };
const stranger = { name: "Sam", email: "sam@example.com", subject: "sam" };

async function setup() {
  const t = convexTest(schema, modules);
  const asOrganizer = t.withIdentity(organizer);
  const asStranger = t.withIdentity(stranger);
  await asOrganizer.mutation(api.users.store, {});
  await asStranger.mutation(api.users.store, {});
  return { t, asOrganizer, asStranger };
}

describe("createEvent", () => {
  test("creates an event owned by the signed-in user", async () => {
    const { t, asOrganizer } = await setup();
    const eventId = await asOrganizer.mutation(
      api.events.createEvent,
      makeEventInput(Date.now(), { title: "  Kigali Tech Meetup " })
    );

    const event = await t.run((ctx) => ctx.db.get(eventId));
    expect(event).toMatchObject({
      title: "Kigali Tech Meetup",
      organizerName: "Olu",
      registrationCount: 0,
    });
    expect(event?.slug).toMatch(/^kigali-tech-meetup-\d+$/);
  });

  test("requires sign-in", async () => {
    const { t } = await setup();
    await expect(
      t.mutation(api.events.createEvent, makeEventInput(Date.now()))
    ).rejects.toThrow(/Unauthenticated/);
  });

  test("rejects invalid input", async () => {
    const { asOrganizer } = await setup();
    await expect(
      asOrganizer.mutation(
        api.events.createEvent,
        makeEventInput(Date.now(), { capacity: -1 })
      )
    ).rejects.toThrow(/Capacity/);
  });
});

describe("updateEvent", () => {
  test("lets the organizer edit details and clear optional fields", async () => {
    const { t, asOrganizer } = await setup();
    const input = makeEventInput(Date.now(), { address: "KG 7 Ave" });
    const eventId = await asOrganizer.mutation(api.events.createEvent, input);
    const before = await t.run((ctx) => ctx.db.get(eventId));

    await asOrganizer.mutation(api.events.updateEvent, {
      eventId,
      ...input,
      title: "Kigali Tech Meetup: Spring Edition",
      address: "",
    });

    const after = await t.run((ctx) => ctx.db.get(eventId));
    expect(after?.title).toBe("Kigali Tech Meetup: Spring Edition");
    expect(after?.address).toBeUndefined();
    expect(after?.slug).toBe(before?.slug);
  });

  test("rejects other users", async () => {
    const { asOrganizer, asStranger } = await setup();
    const input = makeEventInput(Date.now());
    const eventId = await asOrganizer.mutation(api.events.createEvent, input);

    await expect(
      asStranger.mutation(api.events.updateEvent, { eventId, ...input })
    ).rejects.toThrow(/not authorized/);
  });

  test("won't drop capacity below the people already registered", async () => {
    const { t, asOrganizer } = await setup();
    const input = makeEventInput(Date.now());
    const eventId = await asOrganizer.mutation(api.events.createEvent, input);
    await t.run((ctx) => ctx.db.patch(eventId, { registrationCount: 10 }));

    await expect(
      asOrganizer.mutation(api.events.updateEvent, {
        eventId,
        ...input,
        capacity: 5,
      })
    ).rejects.toThrow(/10 people already registered/);
  });
});

describe("getMyEvents", () => {
  test("is empty when signed out", async () => {
    const { t } = await setup();
    expect(await t.query(api.events.getMyEvents, {})).toEqual([]);
  });

  test("lists only the organizer's events", async () => {
    const { asOrganizer, asStranger } = await setup();
    await asOrganizer.mutation(api.events.createEvent, makeEventInput(Date.now()));

    expect(await asOrganizer.query(api.events.getMyEvents, {})).toHaveLength(1);
    expect(await asStranger.query(api.events.getMyEvents, {})).toHaveLength(0);
  });
});

describe("deleteEvent", () => {
  test("rejects other users", async () => {
    const { asOrganizer, asStranger } = await setup();
    const eventId = await asOrganizer.mutation(
      api.events.createEvent,
      makeEventInput(Date.now())
    );
    await expect(
      asStranger.mutation(api.events.deleteEvent, { eventId })
    ).rejects.toThrow(/not authorized/);
  });
});

describe("event dashboard", () => {
  test("is null for other users and malformed ids, not an error", async () => {
    const { asOrganizer, asStranger } = await setup();
    const eventId = await asOrganizer.mutation(
      api.events.createEvent,
      makeEventInput(Date.now())
    );

    const mine = await asOrganizer.query(api.dashboard.getEventDashboard, { eventId });
    expect(mine?.event._id).toBe(eventId);

    expect(
      await asStranger.query(api.dashboard.getEventDashboard, { eventId })
    ).toBeNull();
    expect(
      await asOrganizer.query(api.dashboard.getEventDashboard, { eventId: "not-an-id" })
    ).toBeNull();
    expect(
      await asStranger.query(api.registrations.getEventRegistrations, { eventId })
    ).toEqual([]);
  });
});
