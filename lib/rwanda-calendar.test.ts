import { describe, expect, test } from "vitest";
import { getEventDateWarnings } from "./rwanda-calendar";

// Kigali is UTC+2, so local hour h is UTC hour h - 2.
const kigali = (y: number, m: number, d: number, h: number, min = 0) =>
  Date.UTC(y, m - 1, d, h - 2, min);
const HOUR = 60 * 60 * 1000;
const ids = (start: number, hours: number) =>
  getEventDateWarnings(start, start + hours * HOUR).map((w) => w.id);

describe("getEventDateWarnings", () => {
  test("warns about the last Saturday morning of the month (Umuganda)", () => {
    // 27 March 2027 is the last Saturday of March
    expect(ids(kigali(2027, 3, 27, 9), 2)).toEqual(["umuganda"]);
    // ...but not that afternoon
    expect(ids(kigali(2027, 3, 27, 14), 2)).toEqual([]);
    // ...and not on an earlier Saturday
    expect(ids(kigali(2027, 3, 20, 9), 2)).toEqual([]);
  });

  test("uses Kigali time, not UTC", () => {
    // 06:30-08:30 UTC is 08:30-10:30 in Kigali: inside Umuganda hours
    expect(
      getEventDateWarnings(Date.UTC(2027, 2, 27, 6, 30), Date.UTC(2027, 2, 27, 8, 30))
    ).toHaveLength(1);
  });

  test("warns about Kwibuka commemoration week", () => {
    expect(ids(kigali(2027, 4, 9, 18), 3)).toEqual(["kwibuka"]);
    // 7 April is a holiday too, but the commemoration warning covers it
    expect(ids(kigali(2027, 4, 7, 10), 2)).toEqual(["kwibuka"]);
    expect(ids(kigali(2027, 4, 15, 18), 3)).toEqual([]);
  });

  test("names public holidays, including Umuganura", () => {
    const [heroes] = getEventDateWarnings(kigali(2027, 2, 1, 18), kigali(2027, 2, 1, 21));
    expect(heroes).toEqual({ id: "holiday", holidays: ["National Heroes' Day"] });

    // 6 August 2027 is the first Friday of August
    const [umuganura] = getEventDateWarnings(kigali(2027, 8, 6, 18), kigali(2027, 8, 6, 21));
    expect(umuganura).toEqual({ id: "holiday", holidays: ["Umuganura Day"] });
  });

  test("checks every day of a multi-day event", () => {
    // 30 June to 2 July covers Independence Day
    expect(ids(kigali(2027, 6, 30, 10), 48)).toContain("holiday");
  });

  test("ignores invalid ranges", () => {
    expect(getEventDateWarnings(10, 5)).toEqual([]);
  });
});
