"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useMutationState } from "@/hooks/use-mutation-state";
import { useProtectedQuery } from "@/hooks/use-protected-query";
import { useNow } from "@/hooks/use-now";
import EventForm, { eventToFormValues } from "@/components/event-form";
import { Button } from "@/components/ui/button";

export default function EditEventPage() {
  const params = useParams();
  const router = useRouter();
  const t = useTranslations("Organizer");
  const eventId = params.eventId as string;

  // The dashboard query only returns events the signed-in user organizes
  const data = useProtectedQuery(api.dashboard.getEventDashboard, { eventId });
  const { mutate: updateEvent } = useMutationState(api.events.updateEvent);
  const onlineUrl = useProtectedQuery(
    api.events.getOnlineLink,
    data ? { eventId: data.event._id } : "skip"
  );
  const now = useNow();

  if (data === undefined || (data !== null && onlineUrl === undefined)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }
  if (data === null) notFound();

  const { event } = data;
  if (event.cancelledAt || event.endDate < now) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-6 py-16 text-center">
        <h1 className="text-3xl font-bold">{t("cantEdit")}</h1>
        <p className="text-muted-foreground">
          {event.cancelledAt ? t("cancelledNote") : t("endedNote")}
        </p>
        <Button asChild>
          <Link href={`/my-events/${event._id}`}>{t("backToDashboard")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <EventForm
      key={event._id}
      heading={t("editHeading")}
      submitLabel={t("save")}
      pendingLabel={t("saving")}
      initialValues={{ ...eventToFormValues(event), onlineUrl: onlineUrl ?? "" }}
      onSubmit={async (input) => {
        await updateEvent({ eventId: event._id, ...input });
        toast.success(t("saved"));
        router.push(`/my-events/${event._id}`);
      }}
    />
  );
}
