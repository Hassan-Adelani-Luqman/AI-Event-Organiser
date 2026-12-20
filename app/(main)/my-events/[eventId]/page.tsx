"use client";

import { useProtectedQuery } from "@/hooks/use-protected-query";
import { useMutationState } from "@/hooks/use-mutation-state";
import { formatEventDate, formatLocation, formatPrice } from "@/lib/format";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { notFound } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  TrendingUp,
  Clock,
  Trash2,
  QrCode,
  Loader2,
  CheckCircle,
  Download,
  Search,
  Eye,
  Ban,
  Pencil,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { getCategoryIcon, getCategoryLabel } from "@/lib/data";
import QRScannerModal from "../_components/qr-scanner-modal";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { downloadCsv, toCsv } from "@/lib/csv";
import { describeTimeLeft, isCheckInOpen } from "@/convex/lib/eventTime";
import { useNow } from "@/hooks/use-now";
import { formatRwandanPhoneLocal } from "@/convex/lib/phone";
import { AttendeeCard } from "../_components/attendee-card";

export default function EventDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showQRScanner, setShowQRScanner] = useState(false);
  const now = useNow();

  // Fetch event dashboard data
  const dashboardData = useProtectedQuery(api.dashboard.getEventDashboard, {
    eventId,
  });
  const isLoading = dashboardData === undefined;

  // Fetch registrations
  const registrations = useProtectedQuery(
    api.registrations.getEventRegistrations,
    { eventId }
  );
  const loadingRegistrations = registrations === undefined;

  // Delete event mutation
  const { mutate: deleteEvent, isPending: isDeleting } = useMutationState(
    api.events.deleteEvent
  );

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const { mutate: cancelEvent, isPending: isCancelling } = useMutationState(
    api.events.cancelEvent
  );

  const handleCancel = async () => {
    if (!dashboardData) return;
    try {
      await cancelEvent({ eventId: dashboardData.event._id });
      toast.success("Event cancelled");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to cancel event"));
    }
  };

  const handleDelete = async () => {
    if (!dashboardData) return;

    try {
      await deleteEvent({ eventId: dashboardData.event._id });
      toast.success("Event deleted successfully");
      router.push("/my-events");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete event"));
    }
  };

  const handleExportCSV = () => {
    const confirmed = (registrations ?? []).filter(
      (reg) => reg.status === "confirmed"
    );
    if (!dashboardData || confirmed.length === 0) {
      toast.error("No registrations to export");
      return;
    }
    const { event } = dashboardData;
    const when = (ts: number) =>
      formatEventDate(ts, "yyyy-MM-dd HH:mm", event.timezone);

    const csv = toCsv([
      ["Name", "Email", "Phone", "Registered at", "Checked in", "Checked in at", "Ticket code"],
      ...confirmed.map((reg) => [
        reg.attendeeName,
        reg.attendeeEmail,
        reg.attendeePhone ? formatRwandanPhoneLocal(reg.attendeePhone) : "",
        when(reg.registeredAt),
        reg.checkedIn ? "Yes" : "No",
        reg.checkedInAt ? when(reg.checkedInAt) : "",
        reg.qrCode,
      ]),
    ]);
    const filename = `${event.slug.replace(/-\d+$/, "")}-attendees.csv`;
    downloadCsv(filename, csv);
    toast.success("CSV exported");
  };

  if (isLoading || loadingRegistrations) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (!dashboardData) {
    notFound();
  }

  const { event, stats } = dashboardData;
  const timeLeft = describeTimeLeft(event, now);

  // Filter registrations based on active tab and search
  const filteredRegistrations = registrations?.filter((reg) => {
    const matchesSearch =
      reg.attendeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reg.attendeeEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reg.qrCode.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeTab === "all") return matchesSearch && reg.status === "confirmed";
    if (activeTab === "checked-in")
      return matchesSearch && reg.checkedIn && reg.status === "confirmed";
    if (activeTab === "pending")
      return matchesSearch && !reg.checkedIn && reg.status === "confirmed";

    return matchesSearch;
  });

  return (
    <div className="min-h-screen pb-20 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Navigation */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push("/my-events")}
            className="gap-2 -ml-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Events
          </Button>
        </div>

        {event.coverImage && (
          <div className="relative h-[350px] rounded-2xl overflow-hidden mb-6">
            <Image
              src={event.coverImage}
              alt={event.title}
              fill
              className="object-cover"
              priority
            />
          </div>
        )}

        {/* Event Header */}
        <div className="flex flex-col gap-5 sm:flex-row items-start justify-between mb-4">
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-3">{event.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <Badge variant="outline">
                {getCategoryIcon(event.category)}{" "}
                {getCategoryLabel(event.category)}
              </Badge>
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>{formatEventDate(event.startDate, "PPP", event.timezone)}</span>
              </div>
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>
                  {formatLocation(event)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/events/${event.slug}`)}
              className="gap-2 flex-1"
            >
              <Eye className="w-4 h-4" />
              View
            </Button>
            {!event.cancelledAt && now <= event.endDate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/my-events/${event._id}/edit`)}
                className="gap-2 flex-1"
              >
                <Pencil className="w-4 h-4" />
                Edit
              </Button>
            )}
            {/* With registrations an event can only be cancelled, so
                attendees are told rather than left with dead tickets */}
            {stats.totalRegistrations > 0 ? (
              !event.cancelledAt &&
              now <= event.endDate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmingCancel(true)}
                  disabled={isCancelling}
                  className="text-red-500 hover:text-red-600 gap-2 flex-1"
                >
                  <Ban className="w-4 h-4" />
                  Cancel event
                </Button>
              )
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmingDelete(true)}
                disabled={isDeleting}
                className="text-red-500 hover:text-red-600 gap-2 flex-1"
              >
                <Trash2 className="w-4 h-4" />
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            )}
          </div>
        </div>

        {event.cancelledAt && (
          <div className="mb-8 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
            You cancelled this event. It&apos;s hidden from Explore and nobody can
            register or check in.
          </div>
        )}

        {/* Check-in opens 2 hours before the start and runs until the end */}
        {event.cancelledAt ? null : isCheckInOpen(event, now) ? (
          <Button
            size="lg"
            className="mb-8 w-full gap-2 h-10 bg-linear-to-r from-orange-500 via-pink-500 to-red-500 text-white hover:scale-[1.02]"
            onClick={() => setShowQRScanner(true)}
          >
            <QrCode className="w-6 h-6" />
            Scan QR Code to Check-In
          </Button>
        ) : now < event.startDate ? (
          <p className="mb-8 text-sm text-muted-foreground">
            The check-in scanner opens 2 hours before the event starts.
          </p>
        ) : null}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <Card className="py-0">
            <CardContent className="p-6 flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats.totalRegistrations}/{stats.capacity}
                </p>
                <p className="text-sm text-muted-foreground">Capacity</p>
              </div>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardContent className="p-6 flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.checkedInCount}</p>
                <p className="text-sm text-muted-foreground">Checked In</p>
              </div>
            </CardContent>
          </Card>

          {event.ticketType === "paid" ? (
            <Card className="py-0">
              <CardContent className="p-6 flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {formatPrice(stats.expectedRevenue, event.currency)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Expected at door
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(stats.collectedRevenue, event.currency)}{" "}
                    collected so far
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="py-0">
              <CardContent className="p-6 flex items-center gap-3">
                <div className="p-3 bg-orange-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.checkInRate}%</p>
                  <p className="text-sm text-muted-foreground">Check-in Rate</p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="py-0">
            <CardContent className="p-6 flex items-center gap-3">
              <div className="p-3 bg-amber-100 rounded-lg">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{timeLeft.value}</p>
                <p className="text-sm text-muted-foreground">
                  {timeLeft.label}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Attendee Management */}
        <h2 className="text-2xl font-bold mb-4">Attendee Management</h2>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="all">
              All ({stats.totalRegistrations})
            </TabsTrigger>
            <TabsTrigger value="checked-in">
              Checked In ({stats.checkedInCount})
            </TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({stats.pendingCount})
            </TabsTrigger>
          </TabsList>

          {/* Search and Actions */}
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or QR code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant="outline"
              onClick={handleExportCSV}
              className="gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>

          {/* Attendee List */}
          <TabsContent value={activeTab} className="space-y-3 mt-0">
            {filteredRegistrations && filteredRegistrations.length > 0 ? (
              filteredRegistrations.map((registration) => (
                <AttendeeCard
                  key={registration._id}
                  registration={registration}
                />
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No attendees found
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <ConfirmDialog
        open={confirmingCancel}
        onOpenChange={setConfirmingCancel}
        title="Cancel this event?"
        description="It will be marked as cancelled, taken off Explore and search, and nobody will be able to register or check in. This can't be undone."
        confirmLabel="Cancel event"
        onConfirm={handleCancel}
      />

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete this event?"
        description="This permanently deletes the event and all of its registrations. It can't be undone."
        confirmLabel="Delete event"
        onConfirm={handleDelete}
      />

      {/* QR Scanner Modal */}
      {showQRScanner && (
        <QRScannerModal
          eventId={event._id}
          isOpen={showQRScanner}
          onClose={() => setShowQRScanner(false)}
        />
      )}
    </div>
  );
}
