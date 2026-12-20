import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

const user = { name: "Olu", email: "olu@example.com", subject: "olu" };

const unsplashResult = {
  id: "abc",
  description: null,
  alt_description: "people at a concert",
  urls: { small: "https://images.unsplash.com/small", regular: "https://images.unsplash.com/regular" },
  user: { name: "Ada Photographer", links: { html: "https://unsplash.com/@ada" } },
  links: { download_location: "https://api.unsplash.com/photos/abc/download" },
};

describe("photo search", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv("UNSPLASH_ACCESS_KEY", "test-key");
    fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ results: [unsplashResult] }))
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("searches with the server's key and returns credited photos", async () => {
    const t = convexTest(schema, modules);
    const photos = await t
      .withIdentity(user)
      .action(api.images.searchPhotos, { query: "jazz & blues" });

    expect(photos).toEqual([
      {
        id: "abc",
        description: "people at a concert",
        thumbUrl: "https://images.unsplash.com/small",
        url: "https://images.unsplash.com/regular",
        photographer: "Ada Photographer",
        photographerUrl: "https://unsplash.com/@ada?utm_source=spott&utm_medium=referral",
        downloadLocation: "https://api.unsplash.com/photos/abc/download",
      },
    ]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("query=jazz+%26+blues");
    expect(init.headers.Authorization).toBe("Client-ID test-key");
  });

  test("requires sign-in", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.action(api.images.searchPhotos, { query: "jazz" })
    ).rejects.toThrow(/Sign in/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("only reports downloads to Unsplash", async () => {
    const t = convexTest(schema, modules);
    const asUser = t.withIdentity(user);
    await expect(
      asUser.action(api.images.trackPhotoDownload, {
        downloadLocation: "https://evil.example.com/steal",
      })
    ).rejects.toThrow(/Unsplash/);

    await asUser.action(api.images.trackPhotoDownload, {
      downloadLocation: unsplashResult.links.download_location,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      unsplashResult.links.download_location,
      expect.anything()
    );
  });
});
