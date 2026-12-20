import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

const alice = { name: "Alice", email: "alice@example.com", subject: "alice" };

describe("users", () => {
  test("getCurrentUser returns null when signed out", async () => {
    const t = convexTest(schema, modules);
    expect(await t.query(api.users.getCurrentUser, {})).toBeNull();
  });

  test("getCurrentUser returns null before the user is stored", async () => {
    const t = convexTest(schema, modules);
    const user = await t.withIdentity(alice).query(api.users.getCurrentUser, {});
    expect(user).toBeNull();
  });

  test("store creates the user once and keeps their details in sync", async () => {
    const t = convexTest(schema, modules);
    const asAlice = t.withIdentity(alice);

    const firstId = await asAlice.mutation(api.users.store, {});
    const secondId = await asAlice.mutation(api.users.store, {});
    expect(secondId).toEqual(firstId);

    const user = await asAlice.query(api.users.getCurrentUser, {});
    expect(user).toMatchObject({
      name: "Alice",
      email: "alice@example.com",
      hasCompletedOnboarding: false,
    });

    await t
      .withIdentity({ ...alice, name: "Alice B." })
      .mutation(api.users.store, {});
    const renamed = await asAlice.query(api.users.getCurrentUser, {});
    expect(renamed?.name).toBe("Alice B.");
  });

  test("store requires authentication", async () => {
    const t = convexTest(schema, modules);
    await expect(t.mutation(api.users.store, {})).rejects.toThrow();
  });

  test("completeOnboarding saves valid preferences", async () => {
    const t = convexTest(schema, modules);
    const asAlice = t.withIdentity(alice);
    await asAlice.mutation(api.users.store, {});
    await asAlice.mutation(api.users.completeOnboarding, {
      location: { province: "northern", citySlug: "musanze" },
      interests: ["tech", "music", "music", "food"],
    });
    const user = await asAlice.query(api.users.getCurrentUser, {});
    expect(user).toMatchObject({
      hasCompletedOnboarding: true,
      interests: ["tech", "music", "food"],
      location: { province: "northern", citySlug: "musanze" },
    });
  });

  test("completeOnboarding rejects too few or unknown interests", async () => {
    const t = convexTest(schema, modules);
    const asAlice = t.withIdentity(alice);
    await asAlice.mutation(api.users.store, {});
    const location = { province: "kigali", citySlug: "kigali" };
    await expect(
      asAlice.mutation(api.users.completeOnboarding, {
        location,
        interests: ["tech", "tech", "music"],
      })
    ).rejects.toThrow(/at least 3/);
    await expect(
      asAlice.mutation(api.users.completeOnboarding, {
        location,
        interests: ["tech", "music", "astrology"],
      })
    ).rejects.toThrow(/at least 3/);
  });

  test("completeOnboarding rejects an unknown city", async () => {
    const t = convexTest(schema, modules);
    const asAlice = t.withIdentity(alice);
    await asAlice.mutation(api.users.store, {});
    await expect(
      asAlice.mutation(api.users.completeOnboarding, {
        location: { province: "southern", citySlug: "musanze" },
        interests: ["tech", "music", "food"],
      })
    ).rejects.toThrow(/choose your city/);
  });
});
