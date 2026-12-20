// Time-based event state. Computed in the browser with a ticking clock:
// a Convex query wouldn't re-run just because time passes.
// Shared with the app; keep free of imports.

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Door staff can start scanning this long before the event starts. */
export const CHECK_IN_OPENS_BEFORE_MS = 2 * HOUR;

type Timed = { startDate: number; endDate: number };

export function isCheckInOpen(event: Timed, now: number): boolean {
  return now >= event.startDate - CHECK_IN_OPENS_BEFORE_MS && now <= event.endDate;
}

/** A short "time left" figure for the dashboard. */
export function describeTimeLeft(event: Timed, now: number) {
  if (now > event.endDate) return { value: "Ended", label: "Event over" };
  if (now >= event.startDate) return { value: "Now", label: "Happening now" };

  const left = event.startDate - now;
  if (left >= DAY) {
    return { value: `${Math.floor(left / DAY)}d`, label: "Until it starts" };
  }
  if (left >= HOUR) {
    return { value: `${Math.floor(left / HOUR)}h`, label: "Until it starts" };
  }
  return {
    value: `${Math.max(1, Math.ceil(left / MINUTE))}m`,
    label: "Until it starts",
  };
}
