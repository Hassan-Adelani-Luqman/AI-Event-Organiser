/** The calendar day ("2027-03-28") a timestamp falls on in a time zone. */
export function dayKey(timestamp: number, timeZone: string): string {
  // en-CA formats dates as YYYY-MM-DD, which also sorts as a string.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(timestamp);
}
