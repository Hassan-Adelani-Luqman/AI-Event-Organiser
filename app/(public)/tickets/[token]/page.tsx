"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useQuery } from "convex/react";
import QRCode from "react-qr-code";
import { CalendarPlus, ExternalLink, Loader2, MapPin, Calendar } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useMutationState } from "@/hooks/use-mutation-state";
import { useNow } from "@/hooks/use-now";
import { formatEventDate, formatLocation } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Google Calendar's "add event" link for these details. */
function googleCalendarUrl(event: {
  title: string;
  startDate: number;
  endDate: number;
  description: string;
}) {
  const stamp = (ts: number) =>
    new Date(ts).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.startDate)}/${stamp(event.endDate)}`,
    details: event.description.slice(0, 500),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

// A ticket opened from its secret link, for anyone holding the link
export default function TicketPage() {
  const params = useParams();
  const token = params.token as string;
  const t = useTranslations("Tickets");
  const ticket = useQuery(api.registrations.getTicket, { token });
  const { mutate: cancelByToken } = useMutationState(api.registrations.cancelByToken);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const now = useNow();

  if (ticket === undefined) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }
  if (ticket === null) notFound();

  const { event } = ticket;
  const isCancelled = ticket.status === "cancelled";
  const isValid = !isCancelled && !event.cancelledAt && event.endDate >= now;
  const canCancel = isValid && !ticket.checkedIn;

  const handleCancel = async () => {
    try {
      await cancelByToken({ token });
      toast.success(t("cancelled"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("cancelFailed")));
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 px-6 pb-16">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">{t("ticketFor")}</p>
        <h1 className="text-3xl font-bold">{ticket.attendeeName}</h1>
      </div>

      {event.cancelledAt ? (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-center">
          {t("eventCancelled")}
        </p>
      ) : isCancelled ? (
        <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-center">
          {t("youCancelled")}{" "}
          <Link href={`/events/${event.slug}`} className="underline">
            {t("registerAgain")}
          </Link>
        </p>
      ) : ticket.checkedIn ? (
        <p className="rounded-lg border border-green-500/40 bg-green-500/10 p-3 text-center">
          {t("checkedIn")}
        </p>
      ) : null}

      {isValid && (
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-lg bg-white p-6">
            <QRCode value={ticket.qrCode} size={220} level="H" />
          </div>
          <p className="text-xs text-muted-foreground">{t("code")}</p>
          <p className="font-mono text-xs">{ticket.qrCode}</p>
          <p className="text-sm text-muted-foreground">
            {t("showQr")}
          </p>
        </div>
      )}

      <Card>
        <CardContent className="space-y-3">
          <Link href={`/events/${event.slug}`} className="text-lg font-semibold hover:underline">
            {event.title}
          </Link>
          <p className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4" />
            {formatEventDate(event.startDate, "EEE d MMM yyyy, h:mm a", event.timezone)}
          </p>
          <p className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4" />
            {formatLocation(event)}
            {event.address && ` · ${event.address}`}
          </p>
          {ticket.onlineUrl && (
            <Button asChild className="w-full gap-2">
              <a href={ticket.onlineUrl} target="_blank" rel="noopener noreferrer">
                {t("joinOnline")} <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          )}
          {isValid && (
            <Button asChild variant="outline" className="w-full gap-2">
              <a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">
                <CalendarPlus className="h-4 w-4" /> {t("addToCalendar")}
              </a>
            </Button>
          )}
        </CardContent>
      </Card>

      {canCancel && (
        <Button
          variant="ghost"
          className="w-full text-red-400"
          onClick={() => setConfirmingCancel(true)}
        >
          {t("cancel")}
        </Button>
      )}

      <p className="text-center text-xs text-muted-foreground">
        {t("keepPrivate")}{" "}
        <Link href="/tickets/find" className="underline">
          {t("findOthers")}
        </Link>
      </p>

      <ConfirmDialog
        open={confirmingCancel}
        onOpenChange={setConfirmingCancel}
        title={t("confirmTitle")}
        description={t("confirmBody")}
        confirmLabel={t("confirmButton")}
        onConfirm={handleCancel}
      />
    </div>
  );
}
