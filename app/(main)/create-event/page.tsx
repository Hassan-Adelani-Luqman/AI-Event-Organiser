"use client";

import { useRouter } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useMutationState } from "@/hooks/use-mutation-state";
import EventForm, { clearDraft } from "@/components/event-form";

const DRAFT_KEY = "spott:event-draft";

// Anyone can start an event; signing in is only needed to publish it
// (or to use AI and the photo picker). The draft survives signing in.
export default function CreateEventPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const clerk = useClerk();
  const { mutate: createEvent } = useMutationState(api.events.createEvent);

  const ensureSignedIn = () => {
    // Until Clerk loads we can't tell; don't ask signed-in users to sign in
    if (!isLoaded) {
      toast.info("One moment, still loading…");
      return false;
    }
    if (isSignedIn) return true;
    toast.info("Sign in to continue. Your draft is saved in this browser.");
    clerk.openSignIn({ forceRedirectUrl: window.location.href });
    return false;
  };

  return (
    <EventForm
      heading="Create Event"
      submitLabel="Create Event"
      pendingLabel="Creating..."
      showAiGenerator
      draftKey={DRAFT_KEY}
      ensureSignedIn={ensureSignedIn}
      onSubmit={async (event) => {
        await createEvent(event);
        clearDraft(DRAFT_KEY);
        toast.success("Event created successfully! 🎉");
        router.push("/my-events");
      }}
    />
  );
}
