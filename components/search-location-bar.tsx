"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "convex/react";
import { useState, useEffect, useRef } from "react";
import type * as React from "react";
import { useRouter } from "next/navigation";
import { Search, MapPin, Calendar, Loader2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { formatEventDate, formatLocation } from "@/lib/format";
import { getCategoryIcon } from "@/lib/data";

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CitySelect } from "@/components/city-select";

export default function SearchLocationBar() {
  const router = useRouter();
  const t = useTranslations("Search");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const currentUser = useQuery(api.users.getCurrentUser);
  // The city being browsed; starts at the user's saved city
  const [browseCity, setBrowseCity] = useState<string>();
  const selectedCity = browseCity ?? currentUser?.location?.citySlug;

  const searchResults = useQuery(api.search.searchEvents,
    searchQuery.trim().length >= 2 ? { query: searchQuery, limit: 5 } : "skip");
  const searchLoading = searchResults === undefined;

  function debounce<Args extends unknown[]>(
    func: (...args: Args) => void,
    wait: number
  ) {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    return function executedFunction(...args: Args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  const debouncedSetQuery = useRef(
    debounce((value: string) => setSearchQuery(value), 300)
  ).current;

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    debouncedSetQuery(value);
    setShowSearchResults(value.length >= 2);
  };

  // Enter shows every match on the search page
  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    if (value.length < 2) return;
    setShowSearchResults(false);
    router.push(`/search?q=${encodeURIComponent(value)}`);
  };

  const handleEventClick = (slug: string) => {
    setShowSearchResults(false);
    setSearchQuery("");
    router.push(`/events/${slug}`);
  };

  // Browsing another city doesn't change the user's saved location
  const handleCitySelect = (citySlug: string) => {
    setBrowseCity(citySlug);
    router.push(`/explore/${citySlug}`);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="flex items-center">
      {/* Search Bar */}
      <div className="relative flex w-full" ref={searchRef}>
        <form className="flex-1" role="search" onSubmit={handleSearchSubmit}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            aria-label={t("label")}
            placeholder={t("placeholder")}
            onChange={handleSearchInput}
            onFocus={() => {
              if (searchQuery.length >= 2) setShowSearchResults(true);
            }}
            className="pl-10 w-full h-9 rounded-none rounded-l-md"
          />
        </form>

        {/* Search Results */}
        {showSearchResults && (
          <div className="absolute top-full mt-2 w-[min(24rem,calc(100vw-1.5rem))] bg-background border rounded-lg shadow-lg z-50 max-h-[400px] overflow-y-auto">
            {searchLoading ? (
              <div className="p-4 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-purple-500" />
              </div>
            ) : searchResults && searchResults.length > 0 ? (
              <div className="py-2">
                <p className="px-4 py-2 text-xs font-semibold uppercase text-muted-foreground">
                  {t("results")}
                </p>
                {searchResults.map((event) => (
                  <button
                    key={event._id}
                    onClick={() => handleEventClick(event.slug)}
                    className="w-full px-4 py-3 hover:bg-muted/50 text-left transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-2xl mt-0.5">
                        {getCategoryIcon(event.category)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium mb-1 line-clamp-1">
                          {event.title}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatEventDate(event.startDate, "MMM dd", event.timezone)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {formatLocation(event)}
                          </span>
                        </div>
                      </div>
                      {event.ticketType === "free" && (
                        <Badge variant="secondary" className="text-xs">
                          {t("free")}
                        </Badge>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* City */}
      <CitySelect
        value={selectedCity}
        onChange={handleCitySelect}
        placeholder={t("cityPlaceholder")}
        aria-label={t("cityLabel")}
        className="w-36 h-9 border-l-0 rounded-none rounded-r-md"
      />
    </div>
  );
}
