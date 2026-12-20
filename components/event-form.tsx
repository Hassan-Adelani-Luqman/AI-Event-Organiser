/* eslint-disable react-hooks/incompatible-library */
"use client";

import { useTranslations } from "next-intl";
import type messages from "@/messages/en.json";
import { useEffect, useMemo, useState } from "react";
import type * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format, startOfToday } from "date-fns";
import { AlertTriangle, CalendarIcon, Loader2 } from "lucide-react";
import type { FunctionArgs } from "convex/server";
import { api } from "@/convex/_generated/api";
import { useAction } from "convex/react";
import type { Doc } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import UnsplashImagePicker from "@/components/unsplash-image-picker";
import { PhotoCredit } from "@/components/photo-credit";
import { CitySelect, DistrictSelect } from "@/components/city-select";
import { getCity } from "@/convex/lib/locations";
import { REGION } from "@/convex/lib/region";
import { TZDate } from "@date-fns/tz";
import { getEventDateWarnings } from "@/lib/rwanda-calendar";
import AIEventCreator from "@/components/ai-event-creator";
import { formatEventDate } from "@/lib/format";
import type { GeneratedEvent } from "@/convex/lib/aiEvent";
import { CATEGORIES } from "@/lib/data";
import Image from "next/image";

// HH:MM in 24h
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

type ValidationKey = keyof (typeof messages)["EventForm"]["validation"];

/** The form's rules, with messages from the catalog. */
function createEventSchema(v: (key: ValidationKey) => string) {
  return z
    .object({
      title: z.string().min(5, v("titleMin")),
      description: z.string().min(20, v("descriptionMin")),
      category: z.string().min(1, v("category")),
      startDate: z.date({ error: v("startDate") }),
      endDate: z.date({ error: v("endDate") }),
      startTime: z.string().regex(timeRegex, v("startTime")),
      endTime: z.string().regex(timeRegex, v("endTime")),
      locationType: z.enum(["physical", "online"]).default("physical"),
      venue: z
        .string()
        .url(v("url"))
        .startsWith("https://", v("https"))
        .optional()
        .or(z.literal("")),
      address: z.string().optional(),
      citySlug: z.string().optional(),
      district: z.string().optional(),
      onlineUrl: z
        .string()
        .url("Must be a valid URL")
        .startsWith("https://", "Use an https:// link")
        .optional()
        .or(z.literal("")),
      capacity: z
        .number({ error: "Enter a capacity" })
        .int("Use a whole number")
        .min(1, "Capacity must be at least 1"),
      ticketType: z.enum(["free", "paid"]).default("free"),
      ticketPrice: z
        .number()
        .int("Use a whole number of RWF")
        .min(1, "The price must be at least 1 RWF")
        .optional(),
      coverImage: z.string().optional(),
      coverImageCredit: z
        .object({ name: z.string(), url: z.string() })
        .optional(),
      themeColor: z.string().default("#1e3a8a"),
    })
    .refine((data) => data.locationType === "online" || !!data.citySlug, {
      path: ["citySlug"],
      message: "City is required",
      when: ({ issues }) =>
        !issues.some((issue) =>
          ["locationType", "citySlug"].includes(String(issue.path?.[0]))
        ),
    })
    .refine((data) => data.locationType !== "online" || !!data.onlineUrl, {
      path: ["onlineUrl"],
      message: "Add the meeting link for an online event",
      when: ({ issues }) =>
        !issues.some((issue) =>
          ["locationType", "onlineUrl"].includes(String(issue.path?.[0]))
        ),
    })
    .refine(
      (data) => data.ticketType !== "paid" || data.ticketPrice !== undefined,
      {
        path: ["ticketPrice"],
        message: "Enter a ticket price for a paid event",
        // Check this even while other fields (like the title) are invalid,
        // so every problem shows at once
        when: ({ issues }) =>
          !issues.some((issue) =>
            ["ticketType", "ticketPrice"].includes(String(issue.path?.[0]))
          ),
      }
    );
}

// Empty number inputs become undefined rather than NaN
const toOptionalNumber = (value: string) =>
  value === "" ? undefined : Number(value);

type EventSchema = ReturnType<typeof createEventSchema>;
type EventFormValues = z.output<EventSchema>;
type EventFormInput = z.input<EventSchema>;

/** What the form submits: the fields createEvent and updateEvent take. */
export type EventFormSubmission = FunctionArgs<typeof api.events.createEvent>;

type EventFormProps = {
  heading: string;
  submitLabel: string;
  pendingLabel: string;
  initialValues?: Partial<EventFormInput>;
  showAiGenerator?: boolean;
  /** Save the event; throw to keep the form open and show the error. */
  onSubmit: (event: EventFormSubmission) => Promise<void>;
  /**
   * When set, the form is saved in this browser as you type (under this
   * key) and restored next time, e.g. while signing in to publish.
   */
  draftKey?: string;
  /**
   * Called instead of saving, generating with AI or picking a photo when
   * signing in is needed first; return true to carry on.
   */
  ensureSignedIn?: () => boolean;
};

type Draft = Partial<Record<keyof EventFormInput, unknown>>;

function readDraft(key: string): Partial<EventFormInput> | null {
  try {
    const draft = JSON.parse(
      localStorage.getItem(key) ?? "null"
    ) as Draft | null;
    if (!draft) return null;
    const toDate = (value: unknown) =>
      typeof value === "string" ? new Date(value) : undefined;
    return {
      ...(draft as Partial<EventFormInput>),
      startDate: toDate(draft.startDate),
      endDate: toDate(draft.endDate),
    };
  } catch {
    return null;
  }
}

export function clearDraft(key: string) {
  localStorage.removeItem(key);
}

/** Form values for an existing event (dates as Kigali calendar days). */
export function eventToFormValues(
  event: Doc<"events">
): Partial<EventFormInput> {
  const calendarDay = (timestamp: number) => {
    const local = new TZDate(timestamp, event.timezone);
    return new Date(local.getFullYear(), local.getMonth(), local.getDate());
  };
  return {
    title: event.title,
    description: event.description,
    category: event.category,
    startDate: calendarDay(event.startDate),
    startTime: formatEventDate(event.startDate, "HH:mm", event.timezone),
    endDate: calendarDay(event.endDate),
    endTime: formatEventDate(event.endDate, "HH:mm", event.timezone),
    locationType: event.locationType,
    venue: event.venue ?? "",
    address: event.address ?? "",
    citySlug: event.citySlug,
    district: event.district,
    capacity: event.capacity,
    ticketType: event.ticketType,
    ticketPrice: event.ticketPrice,
    coverImage: event.coverImage,
    coverImageCredit: event.coverImageCredit,
    themeColor: event.themeColor ?? "#1e3a8a",
  };
}

/** The create/edit event form. */
export default function EventForm({
  heading,
  submitLabel,
  pendingLabel,
  initialValues,
  showAiGenerator = false,
  onSubmit: saveEvent,
  draftKey,
  ensureSignedIn = () => true,
}: EventFormProps) {
  const t = useTranslations("EventForm");
  const tv = useTranslations("EventForm.validation");
  // Rebuilt only if the language changes
  const schema = useMemo(() => createEventSchema((key) => tv(key)), [tv]);
  const [showImagePicker, setShowImagePicker] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    getValues,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      locationType: "physical",
      ticketType: "free",
      capacity: 50,
      themeColor: "#1e3a8a",
      category: "",
      citySlug: "",
      startTime: "",
      endTime: "",
      ...initialValues,
    },
  });

  // Restore a saved draft after the first render (localStorage isn't
  // available while rendering on the server), then keep saving it
  useEffect(() => {
    if (!draftKey) return;
    const draft = readDraft(draftKey);
    if (draft) reset({ ...getValues(), ...draft });
    const subscription = watch((values) =>
      localStorage.setItem(draftKey, JSON.stringify(values))
    );
    return () => subscription.unsubscribe();
  }, [draftKey, reset, getValues, watch]);

  const themeColor = watch("themeColor");
  const ticketType = watch("ticketType");
  const citySlug = watch("citySlug");
  const locationType = watch("locationType");
  const isOnline = locationType === "online";
  const startDate = watch("startDate");
  const endDate = watch("endDate");
  const coverImage = watch("coverImage");
  const coverImageCredit = watch("coverImageCredit");
  const trackPhotoDownload = useAction(api.images.trackPhotoDownload);
  const startTime = watch("startTime");
  const endTime = watch("endTime");

  // Color presets - all available to everyone
  const colorPresets = [
    "#1e3a8a",
    "#4c1d95",
    "#065f46",
    "#92400e",
    "#7f1d1d",
    "#831843",
  ];

  // The picked day and time are Kigali wall-clock time, wherever the
  // organizer's browser happens to be.
  const combineDateTime = (date: Date | undefined, time: string) => {
    if (!date || !time) return null;
    const [hh, mm] = time.split(":").map(Number);
    return new TZDate(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      hh,
      mm,
      REGION.timezone
    );
  };

  // Umuganda, Kwibuka and public holidays the chosen times run into
  const plannedStart = combineDateTime(startDate, startTime);
  const plannedEnd = combineDateTime(endDate, endTime);
  const dateWarnings =
    plannedStart && plannedEnd
      ? getEventDateWarnings(plannedStart.getTime(), plannedEnd.getTime())
      : [];

  const onSubmit = async (data: EventFormValues) => {
    try {
      const start = combineDateTime(data.startDate, data.startTime);
      const end = combineDateTime(data.endDate, data.endTime);

      if (!start || !end) {
        toast.error(t("needDateTimes"));
        return;
      }
      if (end.getTime() <= start.getTime()) {
        toast.error(t("endAfterStart"));
        return;
      }

      await saveEvent({
        title: data.title,
        description: data.description,
        category: data.category,
        tags: [data.category],
        startDate: start.getTime(),
        endDate: end.getTime(),
        timezone: REGION.timezone,
        locationType: data.locationType,
        venue: data.venue || undefined,
        address: data.address || undefined,
        province: data.citySlug ? getCity(data.citySlug)?.province : undefined,
        citySlug: data.citySlug || undefined,
        district: data.district,
        onlineUrl:
          data.locationType === "online"
            ? data.onlineUrl || undefined
            : undefined,
        capacity: data.capacity,
        ticketType: data.ticketType,
        ticketPrice: data.ticketPrice || undefined,
        coverImage: data.coverImage || undefined,
        coverImageCredit: data.coverImage ? data.coverImageCredit : undefined,
        themeColor: data.themeColor,
      });
    } catch (error) {
      toast.error(getErrorMessage(error, t("saveFailed")));
    }
  };

  const handleAIGenerate = (generatedData: GeneratedEvent) => {
    setValue("title", generatedData.title);
    setValue("description", generatedData.description);
    // The server leaves out suggestions that weren't valid
    if (generatedData.category) setValue("category", generatedData.category);
    if (generatedData.suggestedCapacity) {
      setValue("capacity", generatedData.suggestedCapacity);
    }
    setValue("ticketType", generatedData.suggestedTicketType);
    toast.success(t("aiFilled"));
  };

  return (
    <div
      // The theme colour is dark, so always use dark-mode text here
      className="dark text-foreground min-h-screen transition-colors duration-300 px-6 py-8 -mt-6 md:-mt-16 lg:-mt-5 lg:rounded-md"
      style={
        {
          backgroundColor: themeColor,
          // Readable secondary text on any theme colour
          "--muted-foreground": "oklch(0.9 0 0)",
        } as React.CSSProperties
      }
    >
      {/* Header */}
      <div className="max-w-6xl mx-auto flex flex-col gap-5 md:flex-row justify-between mb-10">
        <div>
          <h1 className="text-4xl font-bold">{heading}</h1>
        </div>
        {showAiGenerator && (
          <AIEventCreator
            onEventGenerated={handleAIGenerate}
            canOpen={ensureSignedIn}
          />
        )}
      </div>

      <div className="max-w-6xl mx-auto grid md:grid-cols-[320px_1fr] gap-10">
        {/* LEFT: Image + Theme */}
        <div className="space-y-6">
          <div
            className="aspect-square w-full rounded-xl overflow-hidden flex items-center justify-center cursor-pointer border"
            onClick={() => ensureSignedIn() && setShowImagePicker(true)}
          >
            {coverImage ? (
              <Image
                src={coverImage}
                alt={t("coverAlt")}
                className="w-full h-full object-cover"
                width={500}
                height={500}
              />
            ) : (
              <span className="opacity-60 text-sm">
                {t("addCover")}
              </span>
            )}
          </div>
          <PhotoCredit credit={coverImage ? coverImageCredit : undefined} />

          <div className="space-y-2">
            <Label className="text-sm">{t("themeColor")}</Label>
            <div className="flex gap-2 flex-wrap">
              {colorPresets.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="w-10 h-10 rounded-full border-2 transition-all hover:scale-110"
                  style={{
                    backgroundColor: color,
                    borderColor: themeColor === color ? "white" : "transparent",
                  }}
                  onClick={() => setValue("themeColor", color)}
                  aria-label={t("themeColorOption", { color })}
                  aria-pressed={themeColor === color}
                />
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Form */}
        <form
          onSubmit={(e) => {
            // Ask a signed-out visitor to sign in before showing what's
            // missing; their draft is kept either way
            if (!ensureSignedIn()) {
              e.preventDefault();
              return;
            }
            void handleSubmit(onSubmit)(e);
          }}
          className="space-y-8"
        >
          {/* Title */}
          <div>
            <Input
              {...register("title")}
              placeholder={t("name")}
              className="text-3xl font-semibold bg-transparent border-none focus-visible:ring-0"
            />
            {errors.title && (
              <p className="text-sm text-red-400 mt-1">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Date + Time */}
          <div className="grid grid-cols-2 gap-6">
            {/* Start */}
            <div className="space-y-2">
              <Label className="text-sm">{t("start")}</Label>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                    >
                      {startDate ? format(startDate, "PPP") : t("pickDate")}
                      <CalendarIcon className="w-4 h-4 opacity-60" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="p-0">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={(date) => date && setValue("startDate", date)}
                      disabled={(date) => date < startOfToday()}
                    />
                  </PopoverContent>
                </Popover>
                <Input
                  type="time"
                  {...register("startTime")}
                  placeholder={t("timePlaceholder")}
                />
              </div>
              {(errors.startDate || errors.startTime) && (
                <p className="text-sm text-red-400">
                  {errors.startDate?.message || errors.startTime?.message}
                </p>
              )}
            </div>

            {/* End */}
            <div className="space-y-2">
              <Label className="text-sm">{t("end")}</Label>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                    >
                      {endDate ? format(endDate, "PPP") : t("pickDate")}
                      <CalendarIcon className="w-4 h-4 opacity-60" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="p-0">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={(date) => date && setValue("endDate", date)}
                      disabled={(date) => date < (startDate ?? startOfToday())}
                    />
                  </PopoverContent>
                </Popover>
                <Input
                  type="time"
                  {...register("endTime")}
                  placeholder={t("timePlaceholder")}
                />
              </div>
              {(errors.endDate || errors.endTime) && (
                <p className="text-sm text-red-400">
                  {errors.endDate?.message || errors.endTime?.message}
                </p>
              )}
            </div>
          </div>

          {dateWarnings.length > 0 && (
            <div
              role="note"
              className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
            >
              {dateWarnings.map((warning) => (
                <p key={warning.id} className="flex gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  {warning.id === "holiday"
                    ? t("dateWarnings.holiday", {
                        holidays: warning.holidays.join(", "),
                      })
                    : t(`dateWarnings.${warning.id}`)}
                </p>
              ))}
            </div>
          )}

          {/* Category */}
          <div className="space-y-2">
            <Label className="text-sm">{t("category")}</Label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("selectCategory")} />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.icon} {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.category && (
              <p className="text-sm text-red-400">{errors.category.message}</p>
            )}
          </div>

          {/* Location */}
          <div className="space-y-3">
            <Label className="text-sm">{t("location")}</Label>
            <div className="flex items-center gap-6" role="radiogroup">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="physical"
                  {...register("locationType")}
                />
                {t("inPerson")}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="online"
                  {...register("locationType")}
                />
                {t("online")}
              </label>
            </div>

            {isOnline && (
              <div className="space-y-2">
                <Input
                  {...register("onlineUrl")}
                  type="url"
                  aria-label={t("meetingLink")}
                  placeholder={t("meetingLinkPlaceholder")}
                />
                <p className="text-xs opacity-70">
                  {t("meetingLinkNote")}
                </p>
                {errors.onlineUrl && (
                  <p className="text-sm text-red-400">
                    {errors.onlineUrl.message}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={control}
                name="citySlug"
                render={({ field }) => (
                  <CitySelect
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      setValue("district", undefined);
                    }}
                    placeholder={isOnline ? t("cityOptional") : t("selectCity")}
                    aria-label={t("city")}
                    className="w-full"
                  />
                )}
              />
              <Controller
                control={control}
                name="district"
                render={({ field }) => (
                  <DistrictSelect
                    citySlug={citySlug}
                    value={field.value}
                    onChange={field.onChange}
                    className="w-full"
                  />
                )}
              />
            </div>
            {errors.citySlug && (
              <p className="text-sm text-red-400">{errors.citySlug.message}</p>
            )}

            {!isOnline && (
              <div className="space-y-2 mt-6">
                <Label className="text-sm">{t("venue")}</Label>

                <Input
                  {...register("venue")}
                  placeholder={t("venueLink")}
                  type="url"
                />
                {errors.venue && (
                  <p className="text-sm text-red-400">{errors.venue.message}</p>
                )}

                <Input
                  {...register("address")}
                  placeholder={t("address")}
                />
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>{t("description")}</Label>
            <Textarea
              {...register("description")}
              placeholder={t("descriptionPlaceholder")}
              rows={4}
            />
            {errors.description && (
              <p className="text-sm text-red-400">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Ticketing */}
          <div className="space-y-3">
            <Label className="text-sm">{t("tickets")}</Label>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="free"
                  {...register("ticketType")}
                  defaultChecked
                />{" "}
                {t("free")}
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" value="paid" {...register("ticketType")} />{" "}
                {t("paid")}
              </label>
            </div>

            {ticketType === "paid" && (
              <Input
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                placeholder={t("pricePlaceholder")}
                {...register("ticketPrice", { setValueAs: toOptionalNumber })}
              />
            )}
            {ticketType === "paid" && errors.ticketPrice && (
              <p className="text-sm text-red-400">
                {errors.ticketPrice.message}
              </p>
            )}
          </div>

          {/* Capacity */}
          <div className="space-y-2">
            <Label className="text-sm">{t("capacity")}</Label>
            <Input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              {...register("capacity", { valueAsNumber: true })}
              placeholder={t("capacityPlaceholder")}
            />
            {errors.capacity && (
              <p className="text-sm text-red-400">{errors.capacity.message}</p>
            )}
          </div>

          {/* Submit */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-6 text-lg rounded-xl"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> {pendingLabel}
              </>
            ) : (
              submitLabel
            )}
          </Button>
        </form>
      </div>

      {/* Unsplash Picker */}
      {showImagePicker && (
        <UnsplashImagePicker
          isOpen={showImagePicker}
          onClose={() => setShowImagePicker(false)}
          onSelect={(photo) => {
            setValue("coverImage", photo.url);
            setValue("coverImageCredit", {
              name: photo.photographer,
              url: photo.photographerUrl,
            });
            setShowImagePicker(false);
            // Unsplash's terms ask apps to report each photo they use
            void trackPhotoDownload({
              downloadLocation: photo.downloadLocation,
            }).catch(() => {});
          }}
        />
      )}
    </div>
  );
}
