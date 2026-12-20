"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type * as React from "react";
import type { Html5QrcodeScanner } from "html5-qrcode";
import { AlertTriangle, CheckCircle, Loader2, QrCode, XCircle } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useMutationState } from "@/hooks/use-mutation-state";
import { getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type QRScannerModalProps = {
  eventId: Id<"events">;
  isOpen: boolean;
  onClose: () => void;
};

type CheckInResult = {
  kind: "success" | "warning" | "error";
  message: string;
};

// Ignore the same code seen again within this window: the camera reads a
// QR many times per second while it's held up.
const REPEAT_SCAN_MS = 4000;

const RESULT_STYLES = {
  success: { icon: CheckCircle, className: "border-green-500/40 bg-green-500/10 text-green-400" },
  warning: { icon: AlertTriangle, className: "border-amber-500/40 bg-amber-500/10 text-amber-400" },
  error: { icon: XCircle, className: "border-red-500/40 bg-red-500/10 text-red-400" },
};

/**
 * Door check-in: scans ticket QR codes continuously, showing each result
 * inline, with a field for typing a ticket code when a QR won't scan.
 */
export default function QRScannerModal({
  eventId,
  isOpen,
  onClose,
}: QRScannerModalProps) {
  const [cameraState, setCameraState] = useState<"starting" | "ready" | "failed">(
    "starting"
  );
  // Translated when shown, so the camera effect doesn't depend on t
  const [cameraError, setCameraError] = useState<
    { kind: "refused" } | { kind: "failed"; detail?: string } | null
  >(null);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [manualCode, setManualCode] = useState("");
  const t = useTranslations("Scanner");
  const busy = useRef(false);
  const lastScan = useRef({ code: "", at: 0 });

  const { mutate: checkInAttendee, isPending } = useMutationState(
    api.registrations.checkInAttendee
  );

  const checkIn = async (qrCode: string) => {
    const code = qrCode.trim();
    if (!code || busy.current) return;
    busy.current = true;
    try {
      const response = await checkInAttendee({ eventId, qrCode: code });
      const name = response.registration.attendeeName;
      setResult(
        response.success
          ? { kind: "success", message: t("checkedIn", { name }) }
          : { kind: "warning", message: t("alreadyIn", { name }) }
      );
    } catch (error) {
      setResult({
        kind: "error",
        message: getErrorMessage(error, t("failed")),
      });
    } finally {
      busy.current = false;
    }
  };

  const onScan = useEffectEvent((decodedText: string) => {
    const now = Date.now();
    const { code, at } = lastScan.current;
    if (decodedText === code && now - at < REPEAT_SCAN_MS) return;
    lastScan.current = { code: decodedText, at: now };
    void checkIn(decodedText);
  });

  useEffect(() => {
    if (!isOpen) return;
    let scanner: Html5QrcodeScanner | null = null;
    let cancelled = false;

    const start = async () => {
      try {
        // Ask for the camera up front for a clear error if it's refused,
        // then release it so the scanner can open it.
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        if (!cancelled) {
          setCameraState("failed");
          setCameraError({ kind: "refused" });
        }
        return;
      }

      try {
        const { Html5QrcodeScanner } = await import("html5-qrcode");
        if (cancelled) return;
        scanner = new Html5QrcodeScanner(
          "qr-reader",
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
            showTorchButtonIfSupported: true,
            videoConstraints: { facingMode: "environment" },
          },
          /* verbose= */ false
        );
        // Keeps scanning after each read; repeats are filtered in onScan
        scanner.render(onScan, () => {});
        setCameraState("ready");
      } catch (error) {
        if (!cancelled) {
          setCameraState("failed");
          setCameraError({
            kind: "failed",
            detail: error instanceof Error ? error.message : undefined,
          });
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      scanner?.clear().catch(() => {});
    };
  }, [isOpen]);

  const handleManualCheckIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await checkIn(manualCode);
    setManualCode("");
  };

  const ResultIcon = result ? RESULT_STYLES[result.kind].icon : null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-purple-500" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>
            {t("body")}
          </DialogDescription>
        </DialogHeader>

        {result && ResultIcon && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-lg border p-3 text-sm font-medium ${RESULT_STYLES[result.kind].className}`}
          >
            <ResultIcon className="h-5 w-5 shrink-0" />
            {result.message}
          </div>
        )}

        {cameraState === "failed" ? (
          <p className="text-sm text-red-400">
            {cameraError?.kind === "refused"
              ? t("cameraRefused")
              : t("cameraFailed", {
                  detail:
                    (cameraError?.kind === "failed" && cameraError.detail) ||
                    t("unknownError"),
                })}
          </p>
        ) : (
          <>
            <div id="qr-reader" className="w-full" style={{ minHeight: "300px" }} />
            {cameraState === "starting" && (
              <div className="flex items-center justify-center py-2 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-purple-500" />
                {t("starting")}
              </div>
            )}
          </>
        )}

        <form onSubmit={handleManualCheckIn} className="flex gap-2">
          <Input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder={t("code")}
            aria-label={t("code")}
            autoComplete="off"
          />
          <Button type="submit" disabled={isPending || !manualCode.trim()}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t("checkIn")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
