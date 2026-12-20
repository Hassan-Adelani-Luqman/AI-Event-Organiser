import { describe, expect, test } from "vitest";
import { HOUR, makeEventInput } from "../test.fixtures";
import { validateAttendee, validateEventInput, type EventInput } from "./validation";

const NOW = Date.UTC(2027, 0, 10, 12);

const check = (overrides: Partial<EventInput>, options = {}) =>
  validateEventInput(makeEventInput(NOW, overrides), { now: NOW, ...options });

describe("validateEventInput", () => {
  test("accepts a valid event and trims text", () => {
    const result = check({ title: "  Kigali Tech Meetup  ", address: "  " });
    expect(result.title).toBe("Kigali Tech Meetup");
    expect(result.address).toBeUndefined();
  });

  test.each([
    ["short title", { title: "Hey" }, /Title/],
    ["short description", { description: "Too short" }, /Description/],
    ["unknown category", { category: "astrology" }, /category/],
    ["end before start", { endDate: NOW + 23 * HOUR }, /end after/],
    ["start in the past", { startDate: NOW - 2 * HOUR }, /past/],
    ["too long", { endDate: NOW + 40 * 24 * HOUR }, /at most 31 days/],
    ["zero capacity", { capacity: 0 }, /Capacity/],
    ["fractional capacity", { capacity: 2.5 }, /Capacity/],
    ["paid without price", { ticketType: "paid" as const }, /ticket price/],
    ["negative price", { ticketType: "paid" as const, ticketPrice: -5 }, /ticket price/],
    ["http venue", { venue: "http://maps.example.com" }, /https/],
    ["script venue", { venue: "javascript:alert(1)" }, /https/],
    ["bad colour", { themeColor: "red" }, /hex/],
    ["bad time zone", { timezone: "Mars/Olympus" }, /time zone/],
    ["unknown city", { citySlug: "gurugram" }, /valid city/],
    ["city in the wrong province", { province: "northern" }, /valid city/],
    ["district outside the city", { district: "musanze" }, /valid city/],
  ])("rejects %s", (_name, overrides, message) => {
    expect(() => check(overrides)).toThrow(message);
  });

  test("online events need an https meeting link but no city", () => {
    const online = {
      locationType: "online" as const,
      province: undefined,
      citySlug: undefined,
      venue: "https://maps.example.com",
    };
    expect(() => check(online)).toThrow(/meeting link/);
    expect(() => check({ ...online, onlineUrl: "http://meet.example.com" })).toThrow(
      /https/
    );
    const result = check({ ...online, onlineUrl: "https://meet.example.com/abc" });
    expect(result.onlineUrl).toBe("https://meet.example.com/abc");
    expect(result.citySlug).toBeUndefined();
    expect(result.venue).toBeUndefined();
  });

  test("in-person events need a city and never keep a meeting link", () => {
    expect(() => check({ province: undefined, citySlug: undefined })).toThrow(
      /valid city/
    );
    expect(check({ onlineUrl: "https://meet.example.com" }).onlineUrl).toBeUndefined();
  });

  test("keeps an Unsplash photo credit only alongside a photo", () => {
    const credit = { name: "Ada Photographer", url: "https://unsplash.com/@ada?utm_source=spott" };
    const withPhoto = check({
      coverImage: "https://images.unsplash.com/photo-1",
      coverImageCredit: credit,
    });
    expect(withPhoto.coverImageCredit).toEqual(credit);
    expect(check({ coverImageCredit: credit }).coverImageCredit).toBeUndefined();
    expect(() =>
      check({
        coverImage: "https://images.unsplash.com/photo-1",
        coverImageCredit: { name: "x", url: "https://evil.example.com" },
      })
    ).toThrow(/photo credit/);
  });

  test("drops the price of a free event", () => {
    expect(check({ ticketType: "free", ticketPrice: 500 }).ticketPrice).toBeUndefined();
  });

  test("keeps the price of a paid event", () => {
    expect(check({ ticketType: "paid", ticketPrice: 5000 }).ticketPrice).toBe(5000);
  });

  test("allows a past start when editing an event that already began", () => {
    expect(() =>
      check({ startDate: NOW - 2 * HOUR }, { allowPastStart: true })
    ).not.toThrow();
  });
});

describe("validateAttendee", () => {
  test("trims valid details", () => {
    expect(validateAttendee("  Ada ", " ada@example.com ", " ")).toEqual({
      attendeeName: "Ada",
      attendeeEmail: "ada@example.com",
      attendeePhone: undefined,
    });
  });

  test("normalises an optional Rwandan phone number", () => {
    expect(
      validateAttendee("Ada", "ada@example.com", "0788 123 456").attendeePhone
    ).toBe("+250788123456");
    expect(() => validateAttendee("Ada", "ada@example.com", "12345")).toThrow(
      /Rwandan mobile number/
    );
  });

  test.each([
    ["", "ada@example.com"],
    ["Ada", "not-an-email"],
    ["Ada", "ada@example"],
  ])("rejects %j / %j", (name, email) => {
    expect(() => validateAttendee(name, email)).toThrow();
  });
});
