import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import ExploreView from "./_components/explore-view";

const FEATURED_COUNT = 3;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Explore");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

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
