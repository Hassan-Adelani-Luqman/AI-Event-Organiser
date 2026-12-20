import { ConvexError, v, type Infer } from "convex/values";
import { isCategoryId } from "./constants";
import { isValidLocation } from "./locations";
import { normalizeRwandanPhone } from "./phone";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export const EVENT_LIMITS = {
  titleMin: 5,
  titleMax: 120,
  descriptionMin: 20,
  descriptionMax: 5000,
  capacityMax: 100_000,
  priceMax: 10_000_000,
  tagsMax: 10,
  tagMax: 30,
  maxDurationDays: 31,
  // Clock skew allowance for "starts in the past".
  startGraceMinutes: 5,
};

/** Fields an organizer submits when creating or editing an event. */
export const eventInputFields = {
  title: v.string(),
  description: v.string(),
  category: v.string(),
  tags: v.array(v.string()),
  startDate: v.number(),
  endDate: v.number(),
  timezone: v.string(),
  locationType: v.union(v.literal("physical"), v.literal("online")),
  venue: v.optional(v.string()),
  address: v.optional(v.string()),
  province: v.optional(v.string()),
  citySlug: v.optional(v.string()),
  district: v.optional(v.string()),
  onlineUrl: v.optional(v.string()),
  capacity: v.number(),
  ticketType: v.union(v.literal("free"), v.literal("paid")),
  ticketPrice: v.optional(v.number()),
  coverImage: v.optional(v.string()),
  coverImageCredit: v.optional(v.object({ name: v.string(), url: v.string() })),
  themeColor: v.optional(v.string()),
};

const eventInput = v.object(eventInputFields);
export type EventInput = Infer<typeof eventInput>;

function fail(message: string): never {
  throw new ConvexError(message);
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Trim an optional string, turning blank values into undefined. */
function optionalText(value: string | undefined, max: number, label: string) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > max) fail(`${label} must be at most ${max} characters`);
  return trimmed;
}

function requiredText(value: string, max: number, label: string) {
  const trimmed = value.trim();
  if (!trimmed) fail(`${label} is required`);
  if (trimmed.length > max) fail(`${label} must be at most ${max} characters`);
  return trimmed;
}

/**
 * Check an event the organizer submitted and return it normalised (trimmed,
 * blanks removed). Throws a ConvexError with a readable message otherwise.
 *
 * `allowPastStart` lets an edit keep a start time that has already passed.
 */
export function validateEventInput(
  input: EventInput,
  { now = Date.now(), allowPastStart = false } = {}
): EventInput {
  const L = EVENT_LIMITS;

  const title = input.title.trim();
  if (title.length < L.titleMin || title.length > L.titleMax) {
    fail(`Title must be ${L.titleMin}–${L.titleMax} characters`);
  }

  const description = input.description.trim();
  if (
    description.length < L.descriptionMin ||
    description.length > L.descriptionMax
  ) {
    fail(
      `Description must be ${L.descriptionMin}–${L.descriptionMax} characters`
    );
  }

  if (!isCategoryId(input.category)) fail("Please choose a valid category");

  const tags = [...new Set(input.tags.map((t) => t.trim()).filter(Boolean))];
  if (tags.length > L.tagsMax) fail(`Use at most ${L.tagsMax} tags`);
  if (tags.some((t) => t.length > L.tagMax)) {
    fail(`Tags must be at most ${L.tagMax} characters`);
  }

  const { startDate, endDate } = input;
  if (!Number.isFinite(startDate) || !Number.isFinite(endDate)) {
    fail("Start and end times are required");
  }
  if (endDate <= startDate) fail("The event must end after it starts");
  if (endDate - startDate > L.maxDurationDays * DAY) {
    fail(`Events can last at most ${L.maxDurationDays} days`);
  }
  if (!allowPastStart && startDate < now - L.startGraceMinutes * MINUTE) {
    fail("The event can't start in the past");
  }

  if (!isTimeZone(input.timezone)) fail("Unknown time zone");

  if (!Number.isInteger(input.capacity) || input.capacity < 1) {
    fail("Capacity must be a whole number of at least 1");
  }
  if (input.capacity > L.capacityMax) {
    fail(`Capacity can be at most ${L.capacityMax.toLocaleString("en")}`);
  }

  let ticketPrice: number | undefined;
  if (input.ticketType === "paid") {
    const price = input.ticketPrice;
    if (price === undefined || !Number.isInteger(price) || price < 1) {
      fail("Paid events need a ticket price of at least 1");
    }
    if (price > L.priceMax) fail("That ticket price is too high");
    ticketPrice = price;
  }

  const isOnline = input.locationType === "online";
  const province = input.province || undefined;
  const citySlug = input.citySlug || undefined;
  const district = input.district || undefined;
  // Online events may name a city (e.g. where the host is) but needn't
  const hasCity = province !== undefined || citySlug !== undefined;
  if (
    (!isOnline || hasCity) &&
    !isValidLocation(province ?? "", citySlug ?? "", district)
  ) {
    fail("Please choose a valid city");
  }

  const onlineUrl = optionalText(input.onlineUrl, 2000, "Meeting link");
  if (isOnline && !onlineUrl) fail("Online events need a meeting link");
  if (onlineUrl && !isHttpsUrl(onlineUrl)) {
    fail("Meeting link must be an https:// URL");
  }

  const venue = isOnline
    ? undefined
    : optionalText(input.venue, 2000, "Venue link");
  if (venue && !isHttpsUrl(venue)) fail("Venue link must be an https:// URL");

  const coverImage = optionalText(input.coverImage, 2000, "Cover image");
  if (coverImage && !isHttpsUrl(coverImage)) fail("Invalid cover image");

  // A credit only makes sense with a photo, and must link to Unsplash
  let coverImageCredit = coverImage ? input.coverImageCredit : undefined;
  if (coverImageCredit) {
    const name = coverImageCredit.name.trim().slice(0, 100);
    const url = coverImageCredit.url.trim();
    let isUnsplash = false;
    try {
      const { protocol, hostname } = new URL(url);
      isUnsplash = protocol === "https:" && hostname === "unsplash.com";
    } catch {
      isUnsplash = false;
    }
    if (!name || !isUnsplash) fail("Invalid photo credit");
    coverImageCredit = { name, url };
  }

  const themeColor = input.themeColor?.trim() || undefined;
  if (themeColor && !/^#[0-9a-f]{6}$/i.test(themeColor)) {
    fail("Theme colour must be a hex colour like #1e3a8a");
  }

  return {
    ...input,
    title,
    description,
    tags,
    venue,
    address: isOnline ? undefined : optionalText(input.address, 300, "Address"),
    province,
    citySlug,
    district,
    onlineUrl: isOnline ? onlineUrl : undefined,
    ticketPrice,
    coverImage,
    coverImageCredit,
    themeColor,
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Check attendee details, returning them trimmed (phone normalised). */
export function validateAttendee(name: string, email: string, phone?: string) {
  const attendeeName = requiredText(name, 100, "Name");
  // Lower-cased, since emails match guest tickets to accounts
  const attendeeEmail = email.trim().toLowerCase();
  if (attendeeEmail.length > 254 || !EMAIL_PATTERN.test(attendeeEmail)) {
    fail("Please enter a valid email address");
  }

  let attendeePhone: string | undefined;
  if (phone?.trim()) {
    attendeePhone = normalizeRwandanPhone(phone) ?? undefined;
    if (!attendeePhone) {
      fail("Enter a Rwandan mobile number, like 078 123 4567");
    }
  }
  return { attendeeName, attendeeEmail, attendeePhone };
}
