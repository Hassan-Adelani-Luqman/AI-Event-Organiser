import type { Metadata } from "next";
import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import ExploreView from "./_components/explore-view";

const FEATURED_COUNT = 3;

export const metadata: Metadata = {
  title: "Explore events in Rwanda · Spott",
  description:
    "Find tech meetups, concerts, workshops and more happening in Kigali and across Rwanda.",
};

export default async function ExplorePage() {
  const [preloadedFeatured, preloadedPopular, preloadedCategoryCounts] =
    await Promise.all([
      preloadQuery(api.explore.getFeaturedEvents, { limit: FEATURED_COUNT }),
      // Continues after the featured carousel instead of repeating it
      preloadQuery(api.explore.getPopularEvents, { limit: 6, offset: FEATURED_COUNT }),
      preloadQuery(api.explore.getCategoryCounts, {}),
    ]);

  return (
    <ExploreView
      preloadedFeatured={preloadedFeatured}
      preloadedPopular={preloadedPopular}
      preloadedCategoryCounts={preloadedCategoryCounts}
    />
  );
}
