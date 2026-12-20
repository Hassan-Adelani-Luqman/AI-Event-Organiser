"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import EventCard from "@/components/event-card";

const Spinner = () => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
  </div>
);

export default function SearchPage() {
  // useSearchParams needs a Suspense boundary
  return (
    <Suspense fallback={<Spinner />}>
      <SearchResults />
    </Suspense>
  );
}

function SearchResults() {
  const router = useRouter();
  const query = useSearchParams().get("q")?.trim() ?? "";
  const results = useQuery(
    api.search.searchEvents,
    query.length >= 2 ? { query, limit: 50 } : "skip"
  );

  return (
    <div className="mx-auto max-w-7xl px-6 pb-16">
      <h1 className="mb-2 text-4xl font-bold">Search</h1>
      {query.length < 2 ? (
        <p className="text-muted-foreground">
          Type at least two characters in the search box.
        </p>
      ) : results === undefined ? (
        <Spinner />
      ) : results.length === 0 ? (
        <p className="text-muted-foreground">
          No upcoming events match &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <>
          <p className="mb-6 text-muted-foreground">
            {results.length} upcoming event{results.length === 1 ? "" : "s"}{" "}
            matching &ldquo;{query}&rdquo;
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {results.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                onClick={() => router.push(`/events/${event.slug}`)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
