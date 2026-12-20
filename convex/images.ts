import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation } from "./_generated/server";
import { consumeRateLimit } from "./lib/rateLimit";

// Unsplash asks apps to link back with these parameters
const UTM = "utm_source=spott&utm_medium=referral";

export const SEARCHES_PER_HOUR = 60;

export type CoverPhoto = {
  id: string;
  description: string;
  thumbUrl: string;
  url: string;
  photographer: string;
  photographerUrl: string;
  downloadLocation: string;
};

type UnsplashResult = {
  id: string;
  description: string | null;
  alt_description: string | null;
  urls: { small: string; regular: string };
  user: { name: string; links: { html: string } };
  links: { download_location: string };
};

function accessKey() {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) {
    console.error("UNSPLASH_ACCESS_KEY is not set in the Convex environment");
    throw new ConvexError("Photo search isn't available right now");
  }
  return key;
}

export const consumeSearchQuota = internalMutation({
  args: { tokenIdentifier: v.string() },
  handler: async (ctx, { tokenIdentifier }) => {
    await consumeRateLimit(ctx, `photo-search:${tokenIdentifier}`, {
      limit: SEARCHES_PER_HOUR,
      windowMs: 60 * 60 * 1000,
    });
  },
});

// Search Unsplash for cover photos. Runs on the server so the access key
// stays private; signed-in users only, rate-limited.
export const searchPhotos = action({
  args: { query: v.string() },
  handler: async (ctx, args): Promise<CoverPhoto[]> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in to search for photos");

    const query = args.query.trim().slice(0, 100);
    if (!query) return [];

    await ctx.runMutation(internal.images.consumeSearchQuota, {
      tokenIdentifier: identity.tokenIdentifier,
    });

    const url = new URL("https://api.unsplash.com/search/photos");
    url.searchParams.set("query", query);
    url.searchParams.set("per_page", "12");
    url.searchParams.set("orientation", "landscape");
    const response = await fetch(url, {
      headers: { Authorization: `Client-ID ${accessKey()}` },
    });
    if (!response.ok) {
      console.error(`Unsplash search failed (${response.status})`);
      throw new ConvexError("Photo search failed. Please try again.");
    }

    const body = (await response.json()) as { results?: UnsplashResult[] };
    return (body.results ?? []).map((photo) => ({
      id: photo.id,
      description: photo.description ?? photo.alt_description ?? "",
      thumbUrl: photo.urls.small,
      url: photo.urls.regular,
      photographer: photo.user.name,
      photographerUrl: `${photo.user.links.html}?${UTM}`,
      downloadLocation: photo.links.download_location,
    }));
  },
});

// Tell Unsplash a photo was used, as their API terms require.
export const trackPhotoDownload = action({
  args: { downloadLocation: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in first");
    if (!args.downloadLocation.startsWith("https://api.unsplash.com/photos/")) {
      throw new ConvexError("Not an Unsplash download link");
    }

    const response = await fetch(args.downloadLocation, {
      headers: { Authorization: `Client-ID ${accessKey()}` },
    });
    if (!response.ok) {
      console.error(`Unsplash download tracking failed (${response.status})`);
    }
  },
});
