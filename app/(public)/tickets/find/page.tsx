"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type * as React from "react";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useMutationState } from "@/hooks/use-mutation-state";
import { getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Get ticket links by email, for people who registered without an account
export default function FindTicketsPage() {
  const t = useTranslations("Tickets");
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { mutate: requestTicketLinks, isPending } = useMutationState(
    api.registrations.requestTicketLinks
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await requestTicketLinks({ email });
      setSentTo(email.trim());
    } catch (error) {
      toast.error(getErrorMessage(error, t("findFailed")));
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 px-6 pb-16">
      <div>
        <h1 className="mb-2 text-3xl font-bold">{t("findTitle")}</h1>
        <p className="text-muted-foreground">
          {t("findBody")}
        </p>
      </div>

      {sentTo ? (
        <p role="status" className="flex gap-2 rounded-lg border border-purple-500/40 bg-purple-500/10 p-4">
          <Mail className="h-5 w-5 shrink-0" />
          {t("findSent", { email: sentTo })}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("email")}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("emailPlaceholder")}
            />
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t("findSubmit")}
          </Button>
        </form>
      )}
    </div>
  );
}
