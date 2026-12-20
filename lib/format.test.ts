import { describe, expect, test } from "vitest";
import { formatEventDate, formatLocation, formatPrice } from "./format";

describe("formatPrice", () => {
  test("shows whole Rwandan francs with the currency code", () => {
    expect(formatPrice(15000)).toBe("RWF 15,000");
    expect(formatPrice(500, "RWF")).toBe("RWF 500");
  });
});

describe("formatEventDate", () => {
  // 16:00 UTC is 18:00 in Kigali (UTC+2, no daylight saving)
  const instant = Date.UTC(2027, 2, 27, 16, 0);

  test("uses the event's time zone, not the viewer's", () => {
    expect(formatEventDate(instant, "h:mm a")).toBe("6:00 PM");
    expect(formatEventDate(instant, "h:mm a", "UTC")).toBe("4:00 PM");
  });

  test("handles dates that differ across time zones", () => {
    const lateEvening = Date.UTC(2027, 2, 27, 23, 0);
    expect(formatEventDate(lateEvening, "yyyy-MM-dd")).toBe("2027-03-28");
  });
});

describe("formatLocation", () => {
  test("names the city, with the Kigali district when known", () => {
    expect(
      formatLocation({ locationType: "physical", citySlug: "kigali", district: "gasabo" })
    ).toBe("Gasabo, Kigali");
    expect(formatLocation({ locationType: "physical", citySlug: "musanze" })).toBe(
      "Musanze"
    );
    expect(
      formatLocation({ locationType: "physical", citySlug: "musanze", district: "musanze" })
    ).toBe("Musanze");
  });

  test("says Online for online events", () => {
    expect(formatLocation({ locationType: "online", citySlug: "kigali" })).toBe(
      "Online"
    );
  });
});
