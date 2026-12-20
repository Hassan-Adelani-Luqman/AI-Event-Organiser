import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useMutationState } from "@/hooks/use-mutation-state";
import { formatEventDate } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { formatRwandanPhone } from "@/convex/lib/phone";
import type { Doc } from "@/convex/_generated/dataModel";
import { CheckCircle, Circle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

// Attendee Card Component
export function AttendeeCard({
  registration,
}: {
  registration: Doc<"registrations">;
}) {
  const t = useTranslations("Organizer");
  const { mutate: checkInAttendee, isPending: isLoading } = useMutationState(
    api.registrations.checkInAttendee
  );

  const handleManualCheckIn = async () => {
    try {
      const result = await checkInAttendee({
        eventId: registration.eventId,
        qrCode: registration.qrCode,
      });
      if (result.success) {
        toast.success(t("checkInDone"));
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, t("checkInFailed")));
    }
  };

  return (
    <Card className="py-0">
      <CardContent className="p-4 flex items-start gap-4">
        <div
          className={`mt-1 p-2 rounded-full ${
            registration.checkedIn ? "bg-green-100" : "bg-gray-100"
          }`}
        >
          {registration.checkedIn ? (
            <CheckCircle className="w-5 h-5 text-green-600" />
          ) : (
            <Circle className="w-5 h-5 text-gray-400" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold mb-1">{registration.attendeeName}</h3>
          <p className="text-sm text-muted-foreground mb-2">
            {registration.attendeeEmail}
            {registration.attendeePhone &&
              ` · ${formatRwandanPhone(registration.attendeePhone)}`}
          </p>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span>
              {registration.checkedIn
                ? t("attendeeCheckedIn")
                : t("attendeeRegistered")}{" "}
              {registration.checkedIn && registration.checkedInAt
                ? formatEventDate(registration.checkedInAt, "PPp")
                : formatEventDate(registration.registeredAt, "PPp")}
            </span>
            <span className="font-mono">
              {t("qr", { code: registration.qrCode })}
            </span>
          </div>
        </div>

        {!registration.checkedIn && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleManualCheckIn}
            disabled={isLoading}
            className="gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                {t("checkIn")}
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
