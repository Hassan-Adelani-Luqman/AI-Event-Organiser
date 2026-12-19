import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "./_generated/api";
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
  await t.mutation(internal.seed.clear, {});
  const remaining = await t.run(async (ctx) => ({
    users: await ctx.db.query("users").collect(),
    events: await ctx.db.query("events").collect(),
  }));
  expect(remaining).toEqual({ users: [], events: [] });
});
