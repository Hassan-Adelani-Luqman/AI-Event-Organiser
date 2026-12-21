import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import type { TableNames } from "./_generated/dataModel";
import schema from "./schema";
import { modules } from "./test.setup";

test("seeds under a dedicated organizer, not a real user", async () => {
  const t = convexTest(schema, modules);
  await t
    .withIdentity({ name: "Ada", email: "ada@example.com", subject: "ada" })
    .mutation(api.users.store, {});

  await t.mutation(internal.seed.run, {});
  await t.mutation(internal.seed.run, {});

  const { users, events } = await t.run(async (ctx) => ({
    users: await ctx.db.query("users").collect(),
    events: await ctx.db.query("events").collect(),
  }));
  expect(users.map((u) => u.name).sort()).toEqual(["Ada", "Spott Team"]);
  const ada = users.find((u) => u.name === "Ada")!;
  expect(events.length).toBeGreaterThan(0);
  expect(events.every((e) => e.organizerId !== ada._id)).toBe(true);
});

test("clear empties every table", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.run, {});
  // seed.run only fills users and events; add a row to every other table
  await t.run(async (ctx) => {
    const event = (await ctx.db.query("events").first())!;
    await ctx.db.insert("registrations", {
      eventId: event._id,
      attendeeName: "Ada",
      attendeeEmail: "ada@example.com",
      qrCode: "EVT-TEST",
      checkedIn: false,
      status: "confirmed",
      registeredAt: Date.now(),
    });
    await ctx.db.insert("onlineLinks", {
      eventId: event._id,
      url: "https://meet.example.com/x",
    });
    await ctx.db.insert("emails", {
      kind: "ticket",
      to: "ada@example.com",
      subject: "Your ticket",
      html: "<p>Ticket</p>",
      text: "Ticket",
      status: "logged",
      attempts: 1,
    });
    await ctx.db.insert("rateLimits", { key: "test", windowStart: 0, count: 1 });
  });

  await t.mutation(internal.seed.clear, {});

  const tables = Object.keys(schema.tables) as TableNames[];
  const remaining = await t.run(async (ctx) => {
    const counts: Record<string, number> = {};
    for (const table of tables) {
      counts[table] = (await ctx.db.query(table).collect()).length;
    }
    return counts;
  });
  expect(remaining).toEqual(Object.fromEntries(tables.map((table) => [table, 0])));
});
