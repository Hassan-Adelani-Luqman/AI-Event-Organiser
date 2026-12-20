"use client";

import { useTranslations } from "next-intl";
import { formatEventDate, formatLocation } from "@/lib/format";
import { Calendar, MapPin, Users, Trash2, X, QrCode, Eye } from "lucide-react";
import type * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { getCategoryIcon, getCategoryLabel } from "@/lib/data";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Doc, Id } from "@/convex/_generated/dataModel";

type EventCardProps = {
  event: Doc<"events">;
  /** Where the card links to (use this for plain navigation). */
  href?: string;
  /** For cards that do something other than navigate (open a ticket). */
  onClick?: (e?: React.MouseEvent | React.KeyboardEvent) => void;
  onDelete?: (eventId: Id<"events">) => void;
  variant?: "grid" | "list" | "compact";
  action?: "event" | "ticket" | null;
  className?: string;
};

export default function EventCard({
  event,
  href,
  onClick,
  onDelete,
  variant = "grid", // "grid" or "list"
  action = null, // "event" | "ticket" | null
  className = "",
}: EventCardProps) {
  const t = useTranslations("EventCard");
  const interactive = Boolean(href || onClick);
  // A clickable card must also work from the keyboard
  const buttonProps = onClick
    ? {
        role: "button",
        tabIndex: 0,
        "aria-label": event.title,
        onClick,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.target !== e.currentTarget) return; // a button inside the card
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick(e);
          }
        },
      }
    : {};
  const wrap = (card: React.ReactElement) =>
    href ? (
      <Link href={href} className="block rounded-xl">
        {card}
      </Link>
    ) : (
      card
    );

  // List variant (compact horizontal layout)
  if (variant === "list") {
    return wrap(
      <Card
        className={`py-0 group cursor-pointer hover:shadow-lg transition-all hover:border-purple-500/50 ${className}`}
        {...buttonProps}
      >
        <CardContent className="p-3 flex gap-3">
          {/* Event Image */}
          <div className="w-20 h-20 rounded-lg shrink-0 overflow-hidden relative">
            {event.coverImage ? (
              <Image
                src={event.coverImage}
                alt={event.title}
                fill
                className="object-cover"
              />
            ) : (
              <div
                className="absolute inset-0 flex items-center justify-center text-3xl"
                style={{ backgroundColor: event.themeColor }}
              >
                {getCategoryIcon(event.category)}
              </div>
            )}
          </div>

          {/* Event Details */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm mb-1 group-hover:text-purple-400 transition-colors line-clamp-2">
              {event.title}
            </h3>
            <p className="text-xs text-muted-foreground mb-1">
              {formatEventDate(
                event.startDate,
                "EEE, dd MMM, HH:mm",
                event.timezone
              )}
            </p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
              <MapPin className="w-3 h-3" />
              <span className="line-clamp-1">{formatLocation(event)}</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Users className="w-3 h-3" />
              <span>{t("attending", { count: event.registrationCount })}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Grid variant (default - original design)
  return wrap(
    <Card
      className={`overflow-hidden group pt-0 ${interactive ? "cursor-pointer hover:shadow-lg transition-all hover:border-purple-500/50" : ""} ${className}`}
      {...buttonProps}
    >
      <div className="relative h-48 overflow-hidden">
        {event.coverImage ? (
          <Image
            src={event.coverImage}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            width={500}
            height={192}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-4xl"
            style={{ backgroundColor: event.themeColor }}
          >
            {getCategoryIcon(event.category)}
          </div>
        )}
        <div className="absolute top-3 right-3">
          {event.cancelledAt ? (
            <Badge variant="destructive">{t("cancelled")}</Badge>
          ) : (
            <Badge variant="secondary">
              {event.ticketType === "free" ? t("free") : t("paid")}
            </Badge>
          )}
        </div>
      </div>

      <CardContent className="space-y-3">
        <div>
          <Badge variant="outline" className="mb-2">
            {getCategoryIcon(event.category)} {getCategoryLabel(event.category)}
          </Badge>
          <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-purple-400 transition-colors">
            {event.title}
          </h3>
        </div>

        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span>
              {formatEventDate(event.startDate, "PPP", event.timezone)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            <span className="line-clamp-1">{formatLocation(event)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            <span>
              {t("registered", {
                count: event.registrationCount,
                capacity: event.capacity,
              })}
            </span>
          </div>
        </div>

        {action && (
          <div className="flex gap-2 pt-2">
            {/* Primary button */}
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2"
              onClick={(e) => {
                e.stopPropagation();
                onClick?.(e);
              }}
            >
              {action === "event" ? (
                <>
                  <Eye className="w-4 h-4" />
                  {t("view")}
                </>
              ) : (
                <>
                  <QrCode className="w-4 h-4" />
                  {t("showTicket")}
                </>
              )}
            </Button>

            {/* Secondary button - delete / cancel */}
            {onDelete && (
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                aria-label={
                  action === "event" ? t("deleteEvent") : t("cancelRegistration")
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(event._id);
                }}
              >
                {action === "event" ? (
                  <Trash2 className="w-4 h-4" />
                ) : (
                  <X className="w-4 h-4" />
                )}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
