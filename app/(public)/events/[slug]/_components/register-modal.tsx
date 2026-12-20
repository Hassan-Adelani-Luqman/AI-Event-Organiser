"use client";

import { useTranslations } from "next-intl";
import { useMutationState } from "@/hooks/use-mutation-state";
import { formatPrice } from "@/lib/format";
import { useState } from "react";
import type * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Ticket, CheckCircle } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { useClerk, useUser } from "@clerk/nextjs";
import { rememberGuestTicket } from "@/lib/guest-tickets";
import type { Doc } from "@/convex/_generated/dataModel";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

type RegisterModalProps = {
  event: Doc<"events">;
  isOpen: boolean;
  onClose: () => void;
};

export default function RegisterModal({
  event,
  isOpen,
  onClose,
}: RegisterModalProps) {
  const router = useRouter();
  const t = useTranslations("Register");
  const { user, isSignedIn } = useUser();
  const clerk = useClerk();
  // Without an account, register as a guest: the ticket arrives by email
  const isGuest = !isSignedIn;
  const [name, setName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(
    user?.primaryEmailAddress?.emailAddress || ""
  );
  const [phone, setPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [guestTicketToken, setGuestTicketToken] = useState<string | null>(null);

  const register = useMutationState(api.registrations.registerForEvent);
  const registerGuest = useMutationState(api.registrations.registerAsGuest);
  const isLoading = register.isPending || registerGuest.isPending;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim() || !email.trim()) {
      toast.error(t("fillAll"));
      return;
    }

    const details = {
      eventId: event._id,
      attendeeName: name,
      attendeeEmail: email,
      attendeePhone: phone.trim() || undefined,
      marketingOptIn,
    };
    try {
      if (isGuest) {
        const { ticketToken } = await registerGuest.mutate(details);
        rememberGuestTicket(event._id, ticketToken);
        setGuestTicketToken(ticketToken);
      } else {
        await register.mutate(details);
      }

      setIsSuccess(true);
      toast.success(t("success"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("failed")));
    }
  };

  const handleViewTicket = () => {
    router.push(guestTicketToken ? `/tickets/${guestTicketToken}` : "/my-tickets");
    onClose();
  };

  // Success state
  if (isSuccess) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center text-center space-y-4 py-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">{t("doneTitle")}</h2>
              <p className="text-muted-foreground">
                {t("doneBody", { email: email.trim() })}
              </p>
            </div>
            <Separator />
            <div className="w-full space-y-2">
              <Button className="w-full gap-2" onClick={handleViewTicket}>
                <Ticket className="w-4 h-4" />
                {t("viewTicket")}
              </Button>
              <Button variant="outline" className="w-full" onClick={onClose}>
                {t("close")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Registration form
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description", { title: event.title })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Event Summary */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <p className="font-semibold">{event.title}</p>
            <p className="text-sm text-muted-foreground">
              {event.ticketType === "free" ? (
                t("freeEvent")
              ) : (
                <span>
                  {t("price", {
                    price: formatPrice(event.ticketPrice ?? 0, event.currency),
                  })}{" "}
                  <span className="text-xs">{t("payAtVenue")}</span>
                </span>
              )}
            </p>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">{t("name")}</Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("namePlaceholder")}
              required
            />
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">{t("email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("emailPlaceholder")}
              required
            />
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <Label htmlFor="phone">
              {t("phone")}{" "}
              <span className="text-muted-foreground">{t("optional")}</span>
            </Label>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("phonePlaceholder")}
            />
          </div>

          {/* Terms */}
          {/* Transactional email only, unless they opt in */}
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
            />
            {t("marketing")}
          </label>
          <p className="text-xs text-muted-foreground">
            {t("emailNote")}
            {isGuest && (
              <>
                {" "}
                {t("noAccount")}{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => clerk.openSignIn()}
                >
                  {t("signIn")}
                </button>
              </>
            )}
          </p>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isLoading}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" className="flex-1 gap-2" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("registering")}
                </>
              ) : (
                <>
                  <Ticket className="w-4 h-4" />
                  {t("submit")}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
