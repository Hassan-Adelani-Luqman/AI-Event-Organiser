"use client";

import { useTranslations } from "next-intl";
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
  const t = useTranslations("Organizer");
  const { isLoaded, isSignedIn } = useUser();
  const clerk = useClerk();
  const { mutate: createEvent } = useMutationState(api.events.createEvent);

  const ensureSignedIn = () => {
    // Until Clerk loads we can't tell; don't ask signed-in users to sign in
    if (!isLoaded) {
      toast.info(t("loadingClerk"));
      return false;
    }
    if (isSignedIn) return true;
    toast.info(t("signInToContinue"));
    clerk.openSignIn({ forceRedirectUrl: window.location.href });
    return false;
  };

  return (
    <EventForm
      heading={t("createHeading")}
      submitLabel={t("createSubmit")}
      pendingLabel={t("creating")}
      showAiGenerator
      draftKey={DRAFT_KEY}
      ensureSignedIn={ensureSignedIn}
      onSubmit={async (event) => {
        await createEvent(event);
        clearDraft(DRAFT_KEY);
        toast.success(t("created"));
        router.push("/my-events");
      }}
    />
  );
}
