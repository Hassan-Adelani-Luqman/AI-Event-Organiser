"use client";

import { useProtectedQuery } from "@/hooks/use-protected-query";
import { useMutationState } from "@/hooks/use-mutation-state";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import EventCard from "@/components/event-card";
import { ConfirmDialog } from "@/components/confirm-dialog";

export default function MyEventsPage() {
  const router = useRouter();

  const events = useProtectedQuery(api.events.getMyEvents);
  const isLoading = events === undefined;
  const { mutate: deleteEvent } = useMutationState(api.events.deleteEvent);
  const [eventToDelete, setEventToDelete] = useState<Id<"events"> | null>(
    null
  );

  const handleDelete = async () => {
    if (!eventToDelete) return;
    try {
      await deleteEvent({ eventId: eventToDelete });
      toast.success("Event deleted successfully");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete event"));
    }
  };

  // Navigate to event dashboard instead of event detail
  const handleEventClick = (eventId: Id<"events">) => {
    router.push(`/my-events/${eventId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">My Events</h1>
            <p className="text-muted-foreground">Manage your created events</p>
          </div>
        </div>

        {events?.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="max-w-md mx-auto space-y-4">
              <div className="text-6xl mb-4">📅</div>
              <h2 className="text-2xl font-bold">No events yet</h2>
              <p className="text-muted-foreground">
                Create your first event and start managing attendees
              </p>
              <Button asChild className="gap-2">
                <Link href="/create-event">
                  <Plus className="w-4 h-4" />
                  Create Your First Event
                </Link>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events?.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                action="event"
                onClick={() => handleEventClick(event._id)}
                // Events people registered for are cancelled from their dashboard
                onDelete={
                  event.registrationCount === 0 ? setEventToDelete : undefined
                }
              />
            ))}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={eventToDelete !== null}
        onOpenChange={(open) => !open && setEventToDelete(null)}
        title="Delete this event?"
        description="This permanently deletes the event and all of its registrations. It can't be undone."
        confirmLabel="Delete event"
        onConfirm={handleDelete}
      />
    </div>
  );
}
