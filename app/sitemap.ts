import type { MetadataRoute } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { CATEGORIES } from "@/convex/lib/constants";
import { CITIES } from "@/convex/lib/locations";

// Built on request: events change all the time, and the build has no
// database to read from
export const dynamic = "force-dynamic";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await fetchQuery(api.explore.getSitemapEvents, {});
  return [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/explore`, changeFrequency: "daily", priority: 0.9 },
    ...CATEGORIES.map((category) => ({
      url: `${siteUrl}/explore/${category.id}`,
      changeFrequency: "daily" as const,
    })),
    ...CITIES.map((city) => ({
      url: `${siteUrl}/explore/${city.slug}`,
      changeFrequency: "daily" as const,
    })),
    ...events.map((event) => ({
      url: `${siteUrl}/events/${event.slug}`,
      lastModified: new Date(event.updatedAt),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
