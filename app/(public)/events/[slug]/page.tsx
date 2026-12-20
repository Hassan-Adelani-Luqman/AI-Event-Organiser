import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { preloadQuery, preloadedQueryResult } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { formatEventDate, formatLocation } from "@/lib/format";
import EventDetails from "./_components/event-details";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const preloaded = await preloadQuery(api.events.getEventBySlug, { slug });
  const event = preloadedQueryResult(preloaded);
  if (!event) return { title: "Event not found · Spott" };

  const when = formatEventDate(event.startDate, "EEE d MMM yyyy, h:mm a", event.timezone);
  const description = `${when} · ${formatLocation(event)}. ${event.description}`.slice(0, 200);
  return {
    title: `${event.title} · Spott`,
    description,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: { title: event.title, description, type: "website" },
    twitter: { card: "summary_large_image", title: event.title, description },
  };
}

// Rendered on the server so search engines and link previews see the
// event; the client component keeps it live.
export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const preloadedEvent = await preloadQuery(api.events.getEventBySlug, { slug });
  if (!preloadedQueryResult(preloadedEvent)) notFound();

  return <EventDetails preloadedEvent={preloadedEvent} />;
}
