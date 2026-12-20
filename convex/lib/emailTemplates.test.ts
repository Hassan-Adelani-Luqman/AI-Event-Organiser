import { describe, expect, test } from "vitest";
import type { Doc, Id } from "../_generated/dataModel";
import { eventInvite } from "./ics";
import { describeWhen, describeWhere, eventCancelledEmail, ticketEmail } from "./emailTemplates";

const event = {
  _id: "e1" as Id<"events">,
  _creationTime: 0,
  title: "Jazz <Night>",
  description: "Live jazz, food; drinks.\nBring friends",
  slug: "jazz-night-1",
  organizerId: "u1" as Id<"users">,
  organizerName: "Olu",
  category: "music",
  tags: [],
  startDate: Date.UTC(2027, 2, 27, 16),
  endDate: Date.UTC(2027, 2, 27, 19),
  timezone: "Africa/Kigali",
  locationType: "physical",
  country: "RW",
  province: "kigali",
  citySlug: "kigali",
  district: "gasabo",
  address: "KG 7 Ave",
  capacity: 50,
  ticketType: "paid",
  ticketPrice: 5000,
  currency: "RWF",
  registrationCount: 0,
  createdAt: 0,
  updatedAt: 0,
} as Doc<"events">;

describe("email templates", () => {
  test("describe the event in its own time zone", () => {
    // ICU versions differ on the comma after the weekday
    expect(describeWhen(event)).toMatch(/^Saturday,? 27 March 2027, 6:00\sPM – 9:00\sPM$/);
    expect(describeWhere(event)).toBe("KG 7 Ave · Gasabo, Kigali");
    expect(describeWhere({ ...event, locationType: "online" })).toMatch(/^Online/);
  });

  test("escape names and titles in HTML but not in plain text", () => {
    const email = ticketEmail({
      event,
      attendeeName: "<script>Ada</script>",
      ticketUrl: "https://spott.example/tickets/abc",
    });
    expect(email.subject).toBe("Your ticket: Jazz <Night>");
    expect(email.html).toContain("&lt;script&gt;Ada&lt;/script&gt;");
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain('href="https://spott.example/tickets/abc"');
    expect(email.text).toContain("https://spott.example/tickets/abc");
  });

  test("cancellation notes that door payments weren't taken", () => {
    expect(eventCancelledEmail({ event, attendeeName: "Ada" }).html).toContain(
      "haven't been charged"
    );
  });
});

describe("eventInvite", () => {
  const ics = eventInvite(
    {
      uid: "reg-1@spott",
      title: event.title,
      description: event.description,
      start: event.startDate,
      end: event.endDate,
      location: "KG 7 Ave, Kigali",
      url: "https://spott.example/events/jazz-night-1",
    },
    Date.UTC(2027, 0, 1)
  );

  test("uses UTC times and escapes text", () => {
    expect(ics).toContain("DTSTART:20270327T160000Z\r\n");
    expect(ics).toContain("DTEND:20270327T190000Z\r\n");
    expect(ics).toContain("DESCRIPTION:Live jazz\\, food\; drinks.\\nBring friends\r\n");
    expect(ics).toContain("LOCATION:KG 7 Ave\\, Kigali\r\n");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
  });

  test("folds long lines", () => {
    const long = eventInvite({ uid: "x", title: "A".repeat(200), description: "", start: 0, end: 1 });
    for (const line of long.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });
});
