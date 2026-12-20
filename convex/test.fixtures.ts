import type { EventInput } from "./lib/validation";

export const HOUR = 60 * 60 * 1000;

/** A valid event submission starting a day after `now`. */
export function makeEventInput(
  now: number,
  overrides: Partial<EventInput> = {}
): EventInput {
  return {
    title: "Kigali Tech Meetup",
    description: "An evening of talks about building products in Kigali.",
    category: "tech",
    tags: ["tech"],
    startDate: now + 24 * HOUR,
    endDate: now + 27 * HOUR,
    timezone: "Africa/Kigali",
    locationType: "physical",
    province: "kigali",
    citySlug: "kigali",
    capacity: 50,
    ticketType: "free",
    ...overrides,
  };
}
