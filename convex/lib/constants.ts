// Shared by the Convex functions and the app (imported via
// "@/convex/lib/constants"), so the server validates against the same list
// the UI shows. Keep this file free of imports.

export type Category = {
  id: string;
  label: string;
  icon: string;
  description: string;
};

// Event Categories
export const CATEGORIES: Category[] = [
  {
    id: "tech",
    label: "Technology",
    icon: "💻",
    description: "Tech meetups, hackathons, and developer conferences",
  },
  {
    id: "music",
    label: "Music",
    icon: "🎵",
    description: "Concerts, festivals, and live performances",
  },
  {
    id: "sports",
    label: "Sports",
    icon: "⚽",
    description: "Sports events, tournaments, and fitness activities",
  },
  {
    id: "art",
    label: "Art & Culture",
    icon: "🎨",
    description: "Art exhibitions, cultural events, and creative workshops",
  },
  {
    id: "food",
    label: "Food & Drink",
    icon: "🍕",
    description: "Food festivals, cooking classes, and culinary experiences",
  },
  {
    id: "business",
    label: "Business",
    icon: "💼",
    description: "Networking events, conferences, and startup meetups",
  },
  {
    id: "health",
    label: "Health & Wellness",
    icon: "🧘",
    description: "Yoga, meditation, wellness workshops, and health seminars",
  },
  {
    id: "education",
    label: "Education",
    icon: "📚",
    description: "Workshops, seminars, and learning experiences",
  },
  {
    id: "gaming",
    label: "Gaming",
    icon: "🎮",
    description: "Gaming tournaments, esports, and gaming conventions",
  },
  {
    id: "networking",
    label: "Networking",
    icon: "🤝",
    description: "Professional networking and community building events",
  },
  {
    id: "outdoor",
    label: "Outdoor & Adventure",
    icon: "🏕️",
    description: "Hiking, camping, and outdoor activities",
  },
  {
    id: "community",
    label: "Community",
    icon: "👥",
    description: "Local community gatherings and social events",
  },
];

export const CATEGORY_IDS: readonly string[] = CATEGORIES.map((c) => c.id);

export function isCategoryId(id: string): boolean {
  return CATEGORY_IDS.includes(id);
}
