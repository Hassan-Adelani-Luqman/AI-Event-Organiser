"use client";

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
        <h1 className="text-3xl font-bold">This event can&apos;t be edited</h1>
        <p className="text-muted-foreground">
          {event.cancelledAt
            ? "It has been cancelled."
            : "It has already ended."}
        </p>
        <Button asChild>
          <Link href={`/my-events/${event._id}`}>Back to the dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <EventForm
      key={event._id}
      heading="Edit Event"
      submitLabel="Save changes"
      pendingLabel="Saving..."
      initialValues={{ ...eventToFormValues(event), onlineUrl: onlineUrl ?? "" }}
      onSubmit={async (input) => {
        await updateEvent({ eventId: event._id, ...input });
        toast.success("Changes saved");
        router.push(`/my-events/${event._id}`);
      }}
    />
  );
}
