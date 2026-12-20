import { TZDate } from "@date-fns/tz";
import { REGION } from "@/convex/lib/region";

export type DateWarning = {
  id: "umuganda" | "kwibuka" | "holiday";
  message: string;
};

// Public holidays on a fixed date (month-day). Holidays that move each
// year (Good Friday, Eid) aren't listed, so absence isn't a guarantee.
const FIXED_HOLIDAYS: Record<string, string> = {
  "01-01": "New Year's Day",
  "01-02": "the day after New Year's Day",
  "02-01": "National Heroes' Day",
  "04-07": "Genocide against the Tutsi Memorial Day",
  "05-01": "Labour Day",
  "07-01": "Independence Day",
  "07-04": "Liberation Day",
  "08-15": "Assumption Day",
  "12-25": "Christmas Day",
  "12-26": "Boxing Day",
};

const MAX_DAYS_CHECKED = 31;

const pad = (n: number) => String(n).padStart(2, "0");

type Day = { year: number; month: number; date: number; weekday: number };

/** Each calendar day the event touches, in the time zone. */
function daysCovered(start: number, end: number, timeZone: string): Day[] {
  const days: Day[] = [];
  const first = new TZDate(start, timeZone);
  let day = new TZDate(
    first.getFullYear(),
    first.getMonth(),
    first.getDate(),
    timeZone
  );
  while (day.getTime() < end && days.length < MAX_DAYS_CHECKED) {
    days.push({
      year: day.getFullYear(),
      month: day.getMonth(),
      date: day.getDate(),
      weekday: day.getDay(),
    });
    day = new TZDate(day.getFullYear(), day.getMonth(), day.getDate() + 1, timeZone);
  }
  return days;
}

function isLastSaturday({ year, month, date, weekday }: Day) {
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return weekday === 6 && date + 7 > daysInMonth;
}

function isFirstFridayOfAugust({ month, date, weekday }: Day) {
  return month === 7 && weekday === 5 && date <= 7;
}

/**
 * Local dates an organizer in Rwanda should know about before scheduling:
 * Umuganda, Kwibuka commemoration week and public holidays.
 */
export function getEventDateWarnings(
  start: number,
  end: number,
  timeZone: string = REGION.timezone
): DateWarning[] {
  if (!(end > start)) return [];
  const warnings = new Map<DateWarning["id"], DateWarning>();
  const holidays: string[] = [];

  for (const day of daysCovered(start, end, timeZone)) {
    if (isLastSaturday(day)) {
      const from = new TZDate(day.year, day.month, day.date, 8, 0, timeZone);
      const to = new TZDate(day.year, day.month, day.date, 11, 0, timeZone);
      if (start < to.getTime() && end > from.getTime()) {
        warnings.set("umuganda", {
          id: "umuganda",
          message:
            "This overlaps Umuganda, the monthly community work on the last Saturday morning (about 8–11am). Many people won't be free.",
        });
      }
    }

    const monthDay = `${pad(day.month + 1)}-${pad(day.date)}`;
    if (day.month === 3 && day.date >= 7 && day.date <= 13) {
      warnings.set("kwibuka", {
        id: "kwibuka",
        message:
          "This falls in the commemoration week of the Genocide against the Tutsi (7–13 April). Celebratory and entertainment events are generally not held this week; check current official guidance.",
      });
      if (monthDay === "04-07") continue; // already covered above
    }

    const holiday = isFirstFridayOfAugust(day)
      ? "Umuganura Day"
      : FIXED_HOLIDAYS[monthDay];
    if (holiday && !holidays.includes(holiday)) holidays.push(holiday);
  }

  if (holidays.length > 0) {
    warnings.set("holiday", {
      id: "holiday",
      message: `This is on a public holiday in Rwanda: ${holidays.join(", ")}.`,
    });
  }
  return [...warnings.values()];
}
