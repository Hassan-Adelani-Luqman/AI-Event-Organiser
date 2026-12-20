"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { GeneratedEvent } from "@/convex/lib/aiEvent";
import { getErrorMessage } from "@/lib/utils";

export default function AIEventCreator({
  onEventGenerated,
  canOpen = () => true,
}: {
  onEventGenerated: (data: GeneratedEvent) => void;
  /** Called before opening; return false to keep it closed (e.g. to sign in first). */
  canOpen?: () => boolean;
}) {
  const t = useTranslations("AiCreator");
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const generateEventDetails = useAction(api.ai.generateEventDetails);

  const generateEvent = async () => {
    if (!prompt.trim()) {
      toast.error(t("needPrompt"));
      return;
    }

    setLoading(true);
    try {
      const data = await generateEventDetails({ prompt });
      onEventGenerated(data);
      toast.success(t("generated"));
      setIsOpen(false);
      setPrompt("");
    } catch (error) {
      toast.error(
        getErrorMessage(error, t("failed"))
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => setIsOpen(open ? canOpen() : false)}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Sparkles className="w-4 h-4" />
          {t("open")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>
            {t("body")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t("placeholder")}
            rows={6}
            className="resize-none"
          />

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="flex-1"
            >
              {t("cancel")}
            </Button>
            <Button
              onClick={generateEvent}
              disabled={loading || !prompt.trim()}
              className="flex-1 gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("generating")}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {t("generate")}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
