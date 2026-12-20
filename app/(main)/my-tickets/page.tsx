"use client";

import { useTranslations } from "next-intl";
import { useProtectedQuery } from "@/hooks/use-protected-query";
import { useMutationState } from "@/hooks/use-mutation-state";
import { formatEventDate, formatLocation } from "@/lib/format";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Loader2, Ticket } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import QRCode from "react-qr-code";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Link from "next/link";
import EventCard from "@/components/event-card";
import { ConfirmDialog } from "@/components/confirm-dialog";

type Ticket = FunctionReturnType<
  typeof api.registrations.getMyRegistrations
>[number];
type TicketWithEvent = Ticket & { event: Doc<"events"> };

const hasEvent = (ticket: Ticket): ticket is TicketWithEvent =>
  ticket.event !== null;

export default function MyTicketsPage() {
  const router = useRouter();
  const t = useTranslations("Tickets");
  const [selectedTicket, setSelectedTicket] = useState<TicketWithEvent | null>(
    null
  );

  const registrations = useProtectedQuery(api.registrations.getMyRegistrations);
  const isLoading = registrations === undefined;

  const { mutate: cancelRegistration } = useMutationState(
    api.registrations.cancelRegistration
  );
  // Read the clock once per visit (rendering must stay pure)
  const [now] = useState(Date.now);
  const [ticketToCancel, setTicketToCancel] =
    useState<Id<"registrations"> | null>(null);

  const handleCancelRegistration = async () => {
    if (!ticketToCancel) return;
    try {
      await cancelRegistration({ registrationId: ticketToCancel });
      toast.success(t("cancelledSuccess"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("cancelFailedMine")));
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }


  const ticketsWithEvents = (registrations ?? []).filter(hasEvent);
  // A ticket stays usable until its event ends, so late arrivals can
  // still open the QR code.
  const upcomingTickets = ticketsWithEvents.filter(
    (reg) =>
      reg.event.endDate >= now &&
      reg.status === "confirmed" &&
      !reg.event.cancelledAt
  );
  // Cancelled by the attendee, or the whole event cancelled by its organizer
  const cancelledTickets = ticketsWithEvents.filter(
    (reg) =>
      reg.event.endDate >= now &&
      (reg.status === "cancelled" || reg.event.cancelledAt)
  );
  const pastTickets = ticketsWithEvents.filter(
    (reg) => reg.event.endDate < now
  );

  return (
    <div className="min-h-screen pb-20 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">{t("myTitle")}</h1>
          <p className="text-muted-foreground">
            {t("myBody")}
          </p>
        </div>

        {/* Upcoming Tickets */}
        {upcomingTickets.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold mb-4">{t("upcoming")}</h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingTickets.map((registration) => (
                <EventCard
                  key={registration._id}
                  event={registration.event}
                  action="ticket"
                  onClick={() => setSelectedTicket(registration)}
                  onDelete={() => setTicketToCancel(registration._id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Cancelled Tickets */}
        {cancelledTickets.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold mb-4">{t("cancelledHeading")}</h2>
            <p className="text-muted-foreground mb-4">
              {t("cancelledBody")}
            </p>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cancelledTickets.map((registration) => (
                <EventCard
                  key={registration._id}
                  event={registration.event}
                  href={`/events/${registration.event.slug}`}
                  className="opacity-60"
                />
              ))}
            </div>
          </div>
        )}

        {/* Past Tickets */}
        {pastTickets.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-4">{t("past")}</h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastTickets.map((registration) => (
                <EventCard
                  key={registration._id}
                  event={registration.event}
                  action={null}
                  className="opacity-60"
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!upcomingTickets.length &&
          !cancelledTickets.length &&
          !pastTickets.length && (
          <Card className="p-12 text-center">
            <div className="max-w-md mx-auto space-y-4">
              <div className="text-6xl mb-4">🎟️</div>
              <h2 className="text-2xl font-bold">{t("emptyTitle")}</h2>
              <p className="text-muted-foreground">
                {t.rich("emptyBody", {
                  find: (chunks) => (
                    <Link href="/tickets/find" className="underline">
                      {chunks}
                    </Link>
                  ),
                })}
              </p>
              <Button asChild className="gap-2">
                <Link href="/explore">
                  <Ticket className="w-4 h-4" /> {t("browse")}
                </Link>
              </Button>
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={ticketToCancel !== null}
        onOpenChange={(open) => !open && setTicketToCancel(null)}
        title={t("confirmTitle")}
        description={t("confirmBody")}
        confirmLabel={t("confirmButton")}
        onConfirm={handleCancelRegistration}
      />

      {/* QR Code Modal */}
      {selectedTicket && (
        <Dialog
          open={!!selectedTicket}
          onOpenChange={() => setSelectedTicket(null)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("yourTicket")}</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="text-center">
                <p className="font-semibold mb-1">
                  {selectedTicket.attendeeName}
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  {selectedTicket.event.title}
                </p>
              </div>

              <div className="flex justify-center p-6 bg-white rounded-lg">
                <QRCode value={selectedTicket.qrCode} size={200} level="H" />
              </div>

              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">{t("ticketId")}</p>
                <p className="font-mono text-sm">{selectedTicket.qrCode}</p>
              </div>

              <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>
                    {formatEventDate(selectedTicket.event.startDate, "PPP, h:mm a", selectedTicket.event.timezone)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>
                    {formatLocation(selectedTicket.event)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                {t("showQrCheckIn")}
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
