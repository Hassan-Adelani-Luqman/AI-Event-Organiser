"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useMutationState } from "@/hooks/use-mutation-state";
import EventForm from "@/components/event-form";

export default function CreateEventPage() {
  const router = useRouter();
  const { mutate: createEvent } = useMutationState(api.events.createEvent);

  return (
    <EventForm
      heading="Create Event"
      submitLabel="Create Event"
      pendingLabel="Creating..."
      showAiGenerator
      onSubmit={async (event) => {
        await createEvent(event);
        toast.success("Event created successfully! 🎉");
        router.push("/my-events");
      }}
    />
  );
}
