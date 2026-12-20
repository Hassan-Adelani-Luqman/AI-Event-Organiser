"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type * as React from "react";
import Image from "next/image";
import { useAction, useConvexAuth } from "convex/react";
import { Loader2, Search } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { CoverPhoto } from "@/convex/images";
import { getErrorMessage } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type UnsplashImagePickerProps = {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (photo: CoverPhoto) => void;
};

const INITIAL_QUERY = "event";

/** Search Unsplash (through our server) and pick a cover photo. */
export default function UnsplashImagePicker({
  isOpen,
  onClose,
  onSelect,
}: UnsplashImagePickerProps) {
  const t = useTranslations("PhotoPicker");
  const searchPhotos = useAction(api.images.searchPhotos);
  const { isAuthenticated } = useConvexAuth();
  const [query, setQuery] = useState(INITIAL_QUERY);
  const [photos, setPhotos] = useState<CoverPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (text: string) => {
    setLoading(true);
    setError(null);
    try {
      setPhotos(await searchPhotos({ query: text }));
    } catch (err) {
      setError(getErrorMessage(err, t("failed")));
    } finally {
      setLoading(false);
    }
  };

  // Show some photos straight away rather than an empty dialog, once
  // Convex has the sign-in token (right after a page load it may not yet)
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    searchPhotos({ query: INITIAL_QUERY })
      .then((results) => !cancelled && setPhotos(results))
      .catch(
        (err) =>
          !cancelled && setError(getErrorMessage(err, t("failed")))
      )
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [searchPhotos, isAuthenticated, t]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runSearch(query);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchLabel")}
            className="flex-1"
          />
          <Button type="submit" disabled={loading} aria-label={t("search")}>
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
          </Button>
        </form>

        <div className="overflow-y-auto flex-1 -mx-6 px-6">
          {error ? (
            <p className="py-12 text-center text-sm text-red-400">{error}</p>
          ) : loading && photos.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
            </div>
          ) : photos.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">
              {t("none")}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4">
              {photos.map((photo) => (
                <figure key={photo.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => onSelect(photo)}
                    className="relative block aspect-video w-full overflow-hidden rounded-lg border-2 border-transparent hover:border-purple-500 transition-all"
                  >
                    <Image
                      src={photo.thumbUrl}
                      alt={
                        photo.description ||
                        t("photoBy", { name: photo.photographer })
                      }
                      className="w-full h-full object-cover"
                      width={400}
                      height={225}
                    />
                  </button>
                  <figcaption className="truncate text-xs text-muted-foreground">
                    {photo.photographer}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {t.rich("attribution", {
            unsplash: (chunks) => (
              <a
                href="https://unsplash.com/?utm_source=spott&utm_medium=referral"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
      </DialogContent>
    </Dialog>
  );
}
