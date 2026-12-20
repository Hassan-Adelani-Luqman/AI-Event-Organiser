"use client";

import { useTranslations } from "next-intl";
import { usePreloadedQuery, useQuery, type Preloaded } from "convex/react";
import { formatEventDate, formatLocation, formatPrice } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type * as React from "react";
import Image from "next/image";
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  Share2,
  Ticket,
  ExternalLink,
  CheckCircle,
  MessageCircle,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCategoryIcon, getCategoryLabel } from "@/lib/data";
import RegisterModal from "./register-modal";
import { PhotoCredit } from "@/components/photo-credit";
import { useGuestTicket } from "@/lib/guest-tickets";

// Utility function to darken a color
function darkenColor(color: string, amount: number) {
  const colorWithoutHash = color.replace("#", "");
  const num = parseInt(colorWithoutHash, 16);
  const r = Math.max(0, (num >> 16) - amount * 255);
  const g = Math.max(0, ((num >> 8) & 0x00ff) - amount * 255);
  const b = Math.max(0, (num & 0x0000ff) - amount * 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/**
 * The interactive event page. The event is loaded on the server (for
 * search engines and link previews) and stays live here.
 */
export default function EventDetails({
  preloadedEvent,
}: {
  preloadedEvent: Preloaded<typeof api.events.getEventBySlug>;
}) {
  const router = useRouter();
  const t = useTranslations("Event");
  const { user, isLoaded: isClerkLoaded } = useUser();
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  // Read the clock once per visit (rendering must stay pure)
  const [now] = useState(Date.now);
  const currentUser = useQuery(api.users.getCurrentUser);

  // Fetch event details
  const event = usePreloadedQuery(preloadedEvent);

  // Check if user is already registered
  const guestTicketToken = useGuestTicket(event?._id);
  const registration = useQuery(
    api.registrations.checkRegistration,
    event?._id ? { eventId: event._id } : "skip"
  );
  // Only the organizer and registered attendees get the meeting link
  const onlineUrl = useQuery(
    api.events.getOnlineLink,
    event?.locationType === "online" ? { eventId: event._id } : "skip"
  );

  const handleShare = async () => {
    if (!event) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: event.description.slice(0, 100) + "...",
          url: url,
        });
      } catch (error) {
        // User cancelled or error occurred
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(url);
      toast.success(t("linkCopied"));
    }
  };

  const handleWhatsAppShare = () => {
    if (!event) return;
    const text = `${event.title}\n${window.location.href}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // Anyone can register: signed-out visitors register as guests
  const handleRegister = () => setShowRegisterModal(true);

  // Deleted while the page was open
  if (!event) {
    return (
      <p className="py-24 text-center text-muted-foreground">
        {t("unavailable")}
      </p>
    );
  }

  const isEventFull = event.registrationCount >= event.capacity;
  const isEventPast = event.endDate < now;
  // Compare Convex user ids (the Clerk user id is a different value)
  const isOrganizer =
    currentUser != null && currentUser._id === event.organizerId;
  const isRegistered = registration?.status === "confirmed";
  // A ticket this browser got by registering as a guest
  const isGuestRegistered = !user && guestTicketToken !== null;
  const hasCancelled = registration?.status === "cancelled";

  return (
    <div
      style={
        {
          backgroundColor: event.themeColor || "#1e3a8a",
          // Secondary text light enough to read on any theme colour (inline,
          // since the .dark rule would override a class)
          "--muted-foreground": "oklch(0.9 0 0)",
        } as React.CSSProperties
      }
      // The organizer's colour is dark, so always use dark-mode text here
      className="dark text-foreground min-h-screen py-8 -mt-6 md:-mt-16 lg:-mx-5"
    >
      <div className="max-w-7xl mx-auto px-8">
        {/* Event Title & Info */}
        <div className="mb-8">
          <Badge variant="secondary" className="mb-3">
            {getCategoryIcon(event.category)} {getCategoryLabel(event.category)}
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{event.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              <span>
                {formatEventDate(
                  event.startDate,
                  "EEEE, MMMM dd, yyyy",
                  event.timezone
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span>
                {formatEventDate(event.startDate, "h:mm a", event.timezone)} -{" "}
                {formatEventDate(event.endDate, "h:mm a", event.timezone)}
              </span>
            </div>
          </div>
        </div>

        {event.cancelledAt && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/40 bg-red-500/15 p-4 font-medium"
          >
            {t("cancelledBanner")}
          </div>
        )}

        {/* Hero Image */}
        {event.coverImage && (
          <figure className="mb-6">
            <div className="relative h-[400px] rounded-2xl overflow-hidden">
              <Image
                src={event.coverImage}
                alt={event.title}
                fill
                className="object-cover"
                priority
              />
            </div>
            <PhotoCredit
              credit={event.coverImageCredit}
              className="mt-2 text-right text-xs text-white/70"
            />
          </figure>
        )}

        <div className="grid lg:grid-cols-[1fr_380px] gap-8">
          {/* Main Content */}
          <div className="space-y-8">
            {/* Description */}
            <Card
              className={"pt-0"}
              style={{
                backgroundColor: event.themeColor
                  ? darkenColor(event.themeColor, 0.04)
                  : "#1e3a8a",
              }}
            >
              <CardContent className="pt-6">
                <h2 className="text-2xl font-bold mb-4">{t("about")}</h2>
                <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {event.description}
                </p>
              </CardContent>
            </Card>

            {/* Location Details */}
            <Card
              className={"pt-0"}
              style={{
                backgroundColor: event.themeColor
                  ? darkenColor(event.themeColor, 0.04)
                  : "#1e3a8a",
              }}
            >
              <CardContent className="pt-6">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <MapPin className="w-6 h-6 text-purple-500" />
                  {t("location")}
                </h2>

                <div className="space-y-3">
                  <p className="font-medium">{formatLocation(event)}</p>
                  {event.locationType === "online" &&
                    (onlineUrl ? (
                      <Button asChild className="gap-2">
                        <a
                          href={onlineUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t("joinOnline")}
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </Button>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {t("joinAfterRegistering")}
                      </p>
                    ))}
                  {event.address && (
                    <p className="text-sm text-muted-foreground">
                      {event.address}
                    </p>
                  )}
                  {event.venue && (
                    <Button variant="outline" asChild className="gap-2">
                      <a
                        href={event.venue}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("viewOnMap")}
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Organizer Info */}
            <Card
              className={"pt-0"}
              style={{
                backgroundColor: event.themeColor
                  ? darkenColor(event.themeColor, 0.04)
                  : "#1e3a8a",
              }}
            >
              <CardContent className="pt-6">
                <h2 className="text-2xl font-bold mb-4">{t("organizer")}</h2>
                <div className="flex items-center gap-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage
                      src={event.organizerImageUrl}
                      alt={event.organizerName}
                    />
                    <AvatarFallback>
                      {event.organizerName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold">{event.organizerName}</p>
                    <p className="text-sm text-muted-foreground">
                      {t("organizerRole")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Registration Card */}
          <div className="lg:sticky lg:top-24 h-fit">
            <Card
              className={`overflow-hidden py-0`}
              style={{
                backgroundColor: event.themeColor
                  ? darkenColor(event.themeColor, 0.04)
                  : "#1e3a8a",
              }}
            >
              <CardContent className="p-6 space-y-4">
                {/* Price */}
                <div>
                  <p className="text-sm text-muted-foreground mb-1">{t("price")}</p>
                  <p className="text-3xl font-bold">
                    {event.ticketType === "free"
                      ? t("free")
                      : formatPrice(event.ticketPrice ?? 0, event.currency)}
                  </p>
                  {event.ticketType === "paid" && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("payAtEvent")}
                    </p>
                  )}
                </div>

                <Separator />

                {/* Stats */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Users className="w-4 h-4" />
                      <span className="text-sm">{t("attendees")}</span>
                    </div>
                    <p className="font-semibold">
                      {event.registrationCount} / {event.capacity}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span className="text-sm">{t("date")}</span>
                    </div>
                    <p className="font-semibold text-sm">
                      {formatEventDate(
                        event.startDate,
                        "MMM dd",
                        event.timezone
                      )}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">{t("time")}</span>
                    </div>
                    <p className="font-semibold text-sm">
                      {formatEventDate(
                        event.startDate,
                        "h:mm a",
                        event.timezone
                      )}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Registration Button */}
                {event.cancelledAt && !isOrganizer ? (
                  <Button className="w-full" disabled>
                    {t("cancelled")}
                  </Button>
                ) : isOrganizer ? (
                  <Button
                    className="w-full"
                    onClick={() => router.push(`/my-events/${event._id}`)}
                  >
                    {t("manage")}
                  </Button>
                ) : isRegistered || isGuestRegistered ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-medium">
                        {t("registered")}
                      </span>
                    </div>
                    <Button
                      className="w-full gap-2"
                      onClick={() =>
                        router.push(
                          isRegistered
                            ? "/my-tickets"
                            : `/tickets/${guestTicketToken}`
                        )
                      }
                    >
                      <Ticket className="w-4 h-4" />
                      {t("viewTicket")}
                    </Button>
                  </div>
                ) : isEventPast ? (
                  <Button className="w-full" disabled>
                    {t("ended")}
                  </Button>
                ) : isEventFull ? (
                  <Button className="w-full" disabled>
                    {t("full")}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    {hasCancelled && (
                      <p className="text-sm text-muted-foreground">
                        {t("youCancelled")}
                      </p>
                    )}
                    <Button
                      className="w-full gap-2"
                      onClick={handleRegister}
                      // Until Clerk loads we can't tell if the visitor is
                      // signed in, and would wrongly ask them to sign in
                      disabled={!isClerkLoaded}
                    >
                      <Ticket className="w-4 h-4" />
                      {hasCancelled ? t("registerAgain") : t("register")}
                    </Button>
                  </div>
                )}

                {/* Share Button */}
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={handleShare}
                >
                  <Share2 className="w-4 h-4" />
                  {t("share")}
                </Button>
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={handleWhatsAppShare}
                >
                  <MessageCircle className="w-4 h-4" />
                  {t("shareWhatsApp")}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Register Modal */}
      {showRegisterModal && (
        <RegisterModal
          event={event}
          isOpen={showRegisterModal}
          onClose={() => setShowRegisterModal(false)}
        />
      )}
    </div>
  );
}
