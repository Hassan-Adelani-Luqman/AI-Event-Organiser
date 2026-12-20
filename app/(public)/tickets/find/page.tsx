"use client";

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
      toast.error(getErrorMessage(error, "Couldn't send your tickets"));
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 px-6 pb-16">
      <div>
        <h1 className="mb-2 text-3xl font-bold">Find my tickets</h1>
        <p className="text-muted-foreground">
          Registered without an account? Enter the email you used and
          we&apos;ll send you links to your upcoming tickets.
        </p>
      </div>

      {sentTo ? (
        <p role="status" className="flex gap-2 rounded-lg border border-purple-500/40 bg-purple-500/10 p-4">
          <Mail className="h-5 w-5 shrink-0" />
          If {sentTo} has upcoming tickets, we&apos;ve emailed links to them.
          Check your inbox (and spam folder).
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Email my tickets"}
          </Button>
        </form>
      )}
    </div>
  );
}
