"use client";

import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { useQuery } from "convex/react";
import { Sparkles, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import OnboardingModal from "./onboarding-modal";

const DISMISSED_KEY = "spott:onboarding-prompt-dismissed";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/**
 * Invites signed-in users who haven't set their interests and city to do
 * so. Optional: dismissing hides it in this browser, and nothing is
 * blocked while it's open or closed.
 */
export default function OnboardingPrompt() {
  const currentUser = useQuery(api.users.getCurrentUser);
  const t = useTranslations("OnboardingPrompt");
  const [isOpen, setIsOpen] = useState(false);
  const [dismissedNow, setDismissedNow] = useState(false);
  const dismissedBefore = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(DISMISSED_KEY) === "1",
    // Hidden during server rendering; shown after hydration if relevant
    () => true
  );

  if (!currentUser || currentUser.hasCompletedOnboarding) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "1");
    setDismissedNow(true);
  };

  return (
    <>
      {!dismissedBefore && !dismissedNow && (
        <div className="mb-8 flex items-center gap-4 rounded-xl border border-purple-500/30 bg-purple-500/10 p-4">
          <Sparkles className="h-6 w-6 shrink-0 text-purple-400" />
          <div className="flex-1">
            <p className="font-medium">{t("title")}</p>
            <p className="text-sm text-muted-foreground">{t("body")}</p>
          </div>
          <Button size="sm" onClick={() => setIsOpen(true)}>
            {t("setUp")}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={dismiss}
            aria-label={t("dismiss")}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      <OnboardingModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onComplete={() => setIsOpen(false)}
      />
    </>
  );
}
