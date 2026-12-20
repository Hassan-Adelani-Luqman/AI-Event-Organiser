"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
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
  const t = useTranslations("SearchPage");
  const query = useSearchParams().get("q")?.trim() ?? "";
  const results = useQuery(
    api.search.searchEvents,
    query.length >= 2 ? { query, limit: 50 } : "skip"
  );

  return (
    <div className="mx-auto max-w-7xl px-6 pb-16">
      <h1 className="mb-2 text-4xl font-bold">{t("title")}</h1>
      {query.length < 2 ? (
        <p className="text-muted-foreground">
          {t("tooShort")}
        </p>
      ) : results === undefined ? (
        <Spinner />
      ) : results.length === 0 ? (
        <p className="text-muted-foreground">
          {t("none", { query })}
        </p>
      ) : (
        <>
          <p className="mb-6 text-muted-foreground">
            {t("count", { count: results.length, query })}
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {results.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                href={`/events/${event.slug}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
