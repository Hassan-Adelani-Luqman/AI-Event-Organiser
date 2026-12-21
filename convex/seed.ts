import { internalMutation } from "./_generated/server";
import type { Doc, TableNames } from "./_generated/dataModel";
import schema from "./schema";
import { REGION } from "./lib/region";

type SampleEvent = Pick<
  Doc<"events">,
  | "title"
  | "description"
  | "category"
  | "tags"
  | "province"
  | "citySlug"
  | "district"
  | "venue"
  | "address"
  | "capacity"
  | "ticketType"
  | "ticketPrice"
  | "coverImage"
  | "themeColor"
> & {
  /** Local start hour in Kigali, 0-23. */
  startHour: number;
  durationHours: number;
};

const maps = (place: string) =>
  `https://maps.google.com/?q=${encodeURIComponent(place)}`;

// Sample events across Rwanda, for development. Prices are in RWF.
const SAMPLE_EVENTS: SampleEvent[] = [
  {
    title: "Kigali Frontend Night: React & Next.js in Practice",
    description: `An evening of short talks and live demos from frontend developers building products in Kigali.

We'll cover:
- Server and client components in real apps
- Making pages fast on mobile data
- Forms, validation and accessibility

Stay after the talks to meet other developers. Snacks and drinks provided.`,
    category: "tech",
    tags: ["tech", "react", "javascript", "frontend"],
    province: "kigali",
    citySlug: "kigali",
    district: "gasabo",
    venue: maps("Norrsken House Kigali"),
    address: "Norrsken House, Kigali",
    capacity: 80,
    ticketType: "free",
    coverImage: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1200&q=80",
    themeColor: "#1e3a8a",
    startHour: 18,
    durationHours: 3,
  },
  {
    title: "Building with AI APIs: A Hands-on Workshop",
    description: `Bring your laptop and build a small app on top of a large language model API in one afternoon.

You'll learn prompt design, structured outputs, and how to keep costs and latency under control. Some programming experience is expected.`,
    category: "tech",
    tags: ["tech", "ai", "workshop"],
    province: "kigali",
    citySlug: "kigali",
    district: "nyarugenge",
    venue: maps("kLab Kigali"),
    address: "kLab, Nyarugenge, Kigali",
    capacity: 40,
    ticketType: "paid",
    ticketPrice: 5000,
    coverImage: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&q=80",
    themeColor: "#4c1d95",
    startHour: 13,
    durationHours: 4,
  },
  {
    title: "Acoustic Evenings: Live Music Under the Stars",
    description: `An intimate night of acoustic sets from up-and-coming Rwandan artists, from soul to Afro-folk.

Food and drinks available to buy. Bring a jacket, it gets cool after sunset.`,
    category: "music",
    tags: ["music", "acoustic", "live"],
    province: "kigali",
    citySlug: "kigali",
    district: "gasabo",
    venue: maps("Kigali Cultural Village"),
    address: "Kigali Cultural Village, Kimihurura",
    capacity: 150,
    ticketType: "paid",
    ticketPrice: 10000,
    coverImage: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&q=80",
    themeColor: "#831843",
    startHour: 19,
    durationHours: 4,
  },
  {
    title: "Founders Breakfast: Raising Your First Round",
    description: `Early-stage founders share what worked (and what didn't) when raising their first investment.

A candid panel followed by open Q&A and time to meet other founders and investors over breakfast.`,
    category: "business",
    tags: ["business", "startups", "funding"],
    province: "kigali",
    citySlug: "kigali",
    district: "gasabo",
    venue: maps("Kigali Convention Centre"),
    address: "Kigali Convention Centre, KG 2 Roundabout",
    capacity: 60,
    ticketType: "paid",
    ticketPrice: 15000,
    coverImage: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1200&q=80",
    themeColor: "#065f46",
    startHour: 8,
    durationHours: 2,
  },
  {
    title: "Contemporary Art Walk and Artist Talk",
    description: `A guided walk through a contemporary art space, ending with a conversation with two of the exhibiting artists about their work and process.

Free entry. Space is limited, so please register.`,
    category: "art",
    tags: ["art", "culture", "gallery"],
    province: "kigali",
    citySlug: "kigali",
    district: "gasabo",
    venue: maps("Inema Arts Center Kigali"),
    address: "Inema Arts Center, Kacyiru",
    capacity: 40,
    ticketType: "free",
    coverImage: "https://images.unsplash.com/photo-1554080353-a576cf803bda?w=1200&q=80",
    themeColor: "#92400e",
    startHour: 15,
    durationHours: 2,
  },
  {
    title: "Data Skills Bootcamp for Students",
    description: `A one-day bootcamp on spreadsheets, SQL and data visualisation for university students.

No prior experience needed. Bring a laptop if you have one; some will be available to share.`,
    category: "education",
    tags: ["education", "data", "students"],
    province: "southern",
    citySlug: "huye",
    venue: maps("University of Rwanda Huye Campus"),
    address: "Huye Campus, Huye",
    capacity: 100,
    ticketType: "free",
    coverImage: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=80",
    themeColor: "#1e3a8a",
    startHour: 9,
    durationHours: 7,
  },
  {
    title: "Corporate Five-a-Side Football Cup",
    description: `Teams from companies across Kigali compete in a friendly five-a-side tournament.

Come to play or to cheer. Food stalls, music and prizes for the winning team.`,
    category: "sports",
    tags: ["sports", "football", "corporate"],
    province: "kigali",
    citySlug: "kigali",
    district: "nyarugenge",
    venue: maps("Nyamirambo Kigali football pitch"),
    address: "Nyamirambo, Kigali",
    capacity: 200,
    ticketType: "paid",
    ticketPrice: 2000,
    coverImage: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&q=80",
    themeColor: "#065f46",
    startHour: 9,
    durationHours: 8,
  },
  {
    title: "Lake Kivu Food & Coffee Festival",
    description: `A day by the lake celebrating local food and Rwandan coffee: tastings, cooking demos and live music.

Kids under 12 enter free.`,
    category: "food",
    tags: ["food", "coffee", "festival"],
    province: "western",
    citySlug: "rubavu",
    venue: maps("Lake Kivu beach Rubavu"),
    address: "Lakeshore, Rubavu",
    capacity: 300,
    ticketType: "paid",
    ticketPrice: 3000,
    coverImage: "https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=1200&q=80",
    themeColor: "#92400e",
    startHour: 11,
    durationHours: 7,
  },
  {
    title: "Sunrise Yoga by the Lake",
    description: `Start the weekend with a gentle yoga flow and guided breathing as the sun comes up over Lake Kivu.

All levels welcome. Bring a mat or a towel.`,
    category: "health",
    tags: ["health", "yoga", "wellness"],
    province: "western",
    citySlug: "rubavu",
    venue: maps("Lake Kivu Rubavu"),
    address: "Lakeshore, Rubavu",
    capacity: 30,
    ticketType: "free",
    coverImage: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=1200&q=80",
    themeColor: "#831843",
    startHour: 6,
    durationHours: 2,
  },
  {
    title: "Volcano Foothills Hike",
    description: `A guided half-day hike through farmland and forest in the foothills of the Virunga volcanoes, with views over the twin lakes.

Moderate difficulty. Wear good shoes and bring water; transport from Musanze town included.`,
    category: "outdoor",
    tags: ["outdoor", "hiking", "nature"],
    province: "northern",
    citySlug: "musanze",
    venue: maps("Musanze Rwanda"),
    address: "Meeting point: Musanze town centre",
    capacity: 25,
    ticketType: "paid",
    ticketPrice: 8000,
    coverImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&q=80",
    themeColor: "#065f46",
    startHour: 7,
    durationHours: 5,
  },
  {
    title: "Esports Weekend: FIFA & Mobile Legends",
    description: `Two days of console and mobile gaming tournaments, with casual play areas for everyone else.

Sign up for a tournament at the door. Prizes for the top three in each game.`,
    category: "gaming",
    tags: ["gaming", "esports", "tournament"],
    province: "kigali",
    citySlug: "kigali",
    district: "kicukiro",
    venue: maps("Kicukiro Kigali"),
    address: "Kicukiro, Kigali",
    capacity: 120,
    ticketType: "paid",
    ticketPrice: 2000,
    coverImage: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&q=80",
    themeColor: "#4c1d95",
    startHour: 12,
    durationHours: 8,
  },
  {
    title: "Women in Tech Mixer",
    description: `An evening for women working in or moving into tech to meet, swap stories and find mentors.

Short lightning talks, then plenty of time to talk. Everyone who supports women in tech is welcome.`,
    category: "networking",
    tags: ["networking", "tech", "community"],
    province: "kigali",
    citySlug: "kigali",
    district: "gasabo",
    venue: maps("Kimihurura Kigali"),
    address: "Kimihurura, Kigali",
    capacity: 70,
    ticketType: "free",
    coverImage: "https://images.unsplash.com/photo-1573164713988-8665fc963095?w=1200&q=80",
    themeColor: "#831843",
    startHour: 18,
    durationHours: 3,
  },
  {
    title: "Community Tree Planting Day",
    description: `Join neighbours to plant trees along the hillside and share lunch afterwards.

Tools, seedlings and gloves are provided. Families welcome.`,
    category: "community",
    tags: ["community", "environment", "volunteering"],
    province: "southern",
    citySlug: "muhanga",
    venue: maps("Muhanga Rwanda"),
    address: "Muhanga town",
    capacity: 100,
    ticketType: "free",
    coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80",
    themeColor: "#065f46",
    startHour: 9,
    durationHours: 4,
  },
];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
// Kigali is UTC+2 all year (no daylight saving).
const KIGALI_UTC_OFFSET_HOURS = 2;

/** A start time 7–90 days from now at the given Kigali hour. */
function randomStartDate(startHour: number) {
  const days = 7 + Math.floor(Math.random() * 84);
  const day = new Date(Date.now() + days * DAY);
  return Date.UTC(
    day.getUTCFullYear(),
    day.getUTCMonth(),
    day.getUTCDate(),
    startHour - KIGALI_UTC_OFFSET_HOURS
  );
}

function generateSlug(title: string) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    `-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  );
}

const SEED_ORGANIZER_TOKEN = "seed|organizer";

// Seed sample events under a dedicated organizer (never a real user).
// Run with: npx convex run seed:run
export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    let organizer = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", SEED_ORGANIZER_TOKEN)
      )
      .unique();

    if (!organizer) {
      const organizerId = await ctx.db.insert("users", {
        email: "organizer@example.com",
        tokenIdentifier: SEED_ORGANIZER_TOKEN,
        name: "Spott Team",
        hasCompletedOnboarding: true,
        location: { province: "kigali", citySlug: REGION.defaultCitySlug },
        interests: ["tech", "music", "business"],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      organizer = await ctx.db.get(organizerId);
    }
    if (!organizer) {
      throw new Error("Could not create the seed organizer");
    }

    for (const { startHour, durationHours, ...eventData } of SAMPLE_EVENTS) {
      const startDate = randomStartDate(startHour);
      const registrationCount = Math.floor(
        Math.random() * eventData.capacity * 0.7
      );

      await ctx.db.insert("events", {
        ...eventData,
        slug: generateSlug(eventData.title),
        organizerId: organizer._id,
        organizerName: organizer.name,
        startDate,
        endDate: startDate + durationHours * HOUR,
        timezone: REGION.timezone,
        locationType: "physical" as const,
        country: REGION.countryCode,
        currency: REGION.currency,
        registrationCount,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    return { count: SAMPLE_EVENTS.length };
  },
});

// Delete every document in every table. For resetting a dev deployment
// (for example before a schema change). Run with: npx convex run seed:clear
export const clear = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Every table in the schema, so new tables can't be missed
    const tables = Object.keys(schema.tables) as TableNames[];
    const deleted: Record<string, number> = {};

    for (const table of tables) {
      const docs = await ctx.db.query(table).collect();
      for (const doc of docs) {
        await ctx.db.delete(doc._id);
      }
      deleted[table] = docs.length;
    }

    return deleted;
  },
});
