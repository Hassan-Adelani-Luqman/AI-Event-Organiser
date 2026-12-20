"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import EventCard from "@/components/event-card";

/** A few popular upcoming events for the landing page. */
export default function LandingEvents() {
  const events = useQuery(api.explore.getPopularEvents, { limit: 3 });

  if (events === undefined) {
    return (
      <div className="grid gap-6 md:grid-cols-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-80 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }
  if (events.length === 0) return null;

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {events.map((event) => (
        <Link key={event._id} href={`/events/${event.slug}`} className="block rounded-xl">
          <EventCard event={event} className="h-full" />
        </Link>
      ))}
    </div>
  );
}
