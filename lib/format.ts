import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { getCity, getDistrict } from "@/convex/lib/locations";
import { REGION } from "@/convex/lib/region";

/**
 * A price such as "RWF 15,000". The currency code is written out rather
 * than taken from Intl's currency symbol, which differs between ICU
 * versions (RF, FRw) and would make server and browser output disagree.
 */
export function formatPrice(
  amount: number,
  currency: string = REGION.currency
): string {
  const number = new Intl.NumberFormat("en", {
    maximumFractionDigits: currency === "RWF" ? 0 : 2,
  }).format(amount);
  return `${currency} ${number}`;
}

/**
 * Format a timestamp with a date-fns pattern in the event's time zone, so
 * everyone sees the event's local time (and server and browser agree).
 */
export function formatEventDate(
  timestamp: number,
  pattern: string,
  timeZone: string = REGION.timezone
): string {
  return format(new TZDate(timestamp, timeZone), pattern);
}

type Locatable = {
  locationType: "physical" | "online";
  citySlug?: string;
  district?: string;
};

/** "Gasabo, Kigali", "Musanze" or "Online". */
export function formatLocation(event: Locatable): string {
  if (event.locationType === "online") return "Online";
  if (!event.citySlug) return REGION.countryName;
  const city = getCity(event.citySlug)?.name ?? event.citySlug;
  const district = event.district ? getDistrict(event.district) : undefined;
  return district && district.name !== city ? `${district.name}, ${city}` : city;
}
