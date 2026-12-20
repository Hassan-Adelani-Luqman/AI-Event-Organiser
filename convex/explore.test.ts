import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import schema from "./schema";
import { HOUR, makeEventInput } from "./test.fixtures";
import { modules } from "./test.setup";

type Seed = Partial<Doc<"events">> & { title: string };

async function setup(events: Seed[]) {
  const t = convexTest(schema, modules);
  const now = Date.now();
  await t.run(async (ctx) => {
    const organizerId = await ctx.db.insert("users", {
      email: "olu@example.com",
      tokenIdentifier: "olu",
      name: "Olu",
      hasCompletedOnboarding: true,
      createdAt: now,
      updatedAt: now,
    });
    for (const seed of events) {
      await ctx.db.insert("events", {
        ...makeEventInput(now),
        country: "RW",
        currency: "RWF",
        slug: seed.title.toLowerCase().replace(/\W+/g, "-"),
        organizerId,
        organizerName: "Olu",
        registrationCount: 0,
        createdAt: now,
        updatedAt: now,
        ...seed,
      });
    }
  });
  return { t, now };
}

const titles = (events: { title: string }[]) => events.map((e) => e.title);
const ago = (hours: number) => Date.now() - hours * HOUR;
const ahead = (hours: number) => Date.now() + hours * HOUR;

describe("explore", () => {
  test("includes events in progress but not ones that have ended", async () => {
    const { t } = await setup([
      { title: "Ended", startDate: ago(5), endDate: ago(2) },
      { title: "Happening now", startDate: ago(1), endDate: ahead(2) },
      { title: "Upcoming", startDate: ahead(24), endDate: ahead(27) },
    ]);
    const events = await t.query(api.explore.getPopularEvents, { limit: 10 });
    expect(titles(events).sort()).toEqual(["Happening now", "Upcoming"]);
  });

  test("featured shows the most popular; popular continues after them", async () => {
    const { t } = await setup(
      [5, 50, 20, 40, 10].map((count) => ({
        title: `Event ${count}`,
        registrationCount: count,
      }))
    );
    const featured = await t.query(api.explore.getFeaturedEvents, { limit: 2 });
    const popular = await t.query(api.explore.getPopularEvents, {
      limit: 10,
      offset: 2,
    });
    expect(titles(featured)).toEqual(["Event 50", "Event 40"]);
    expect(titles(popular)).toEqual(["Event 20", "Event 10", "Event 5"]);
  });

  test("filters by category", async () => {
    const { t } = await setup([
      { title: "Tech night", category: "tech" },
      { title: "Jazz night", category: "music" },
    ]);
    const events = await t.query(api.explore.getEventsByCategory, {
      category: "music",
    });
    expect(titles(events)).toEqual(["Jazz night"]);
  });

  test("filters by city", async () => {
    const { t } = await setup([
      { title: "In Kigali", province: "kigali", citySlug: "kigali" },
      { title: "In Musanze", province: "northern", citySlug: "musanze" },
      {
        title: "Ended in Musanze",
        province: "northern",
        citySlug: "musanze",
        startDate: ago(5),
        endDate: ago(2),
      },
    ]);
    const events = await t.query(api.explore.getEventsByCity, {
      citySlug: "musanze",
    });
    expect(titles(events)).toEqual(["In Musanze"]);
  });

  test("counts upcoming events per category", async () => {
    const { t } = await setup([
      { title: "A", category: "tech" },
      { title: "B", category: "tech" },
      { title: "C", category: "music" },
      { title: "Old", category: "music", startDate: ago(5), endDate: ago(2) },
    ]);
    expect(await t.query(api.explore.getCategoryCounts, {})).toEqual({
      tech: 2,
      music: 1,
    });
  });
});

describe("search", () => {
  test("finds upcoming events by title", async () => {
    const { t } = await setup([
      { title: "Kigali Jazz Festival", category: "music" },
      { title: "Kigali Jazz Reunion", startDate: ago(5), endDate: ago(2) },
    ]);
    const results = await t.query(api.search.searchEvents, { query: "jazz" });
    expect(titles(results)).toEqual(["Kigali Jazz Festival"]);
  });
});

describe("getForYou", () => {
  test("lists open events in the user's interests, soonest first", async () => {
    const { t } = await setup([
      { title: "Later tech", category: "tech", startDate: ahead(48), endDate: ahead(50) },
      { title: "Soon music", category: "music", startDate: ahead(5), endDate: ahead(7) },
      { title: "Sports", category: "sports" },
      { title: "Cancelled tech", category: "tech", cancelledAt: Date.now() },
    ]);
    const ada = t.withIdentity({ name: "Ada", email: "ada@example.com", subject: "ada" });
    await ada.mutation(api.users.store, {});

    expect(await ada.query(api.explore.getForYou, {})).toEqual([]);

    await ada.mutation(api.users.completeOnboarding, {
      location: { province: "kigali", citySlug: "kigali" },
      interests: ["tech", "music", "food"],
    });
    expect(titles(await ada.query(api.explore.getForYou, {}))).toEqual([
      "Soon music",
      "Later tech",
    ]);
    expect(await t.query(api.explore.getForYou, {})).toEqual([]);
  });
});
