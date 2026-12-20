import { describe, expect, test } from "vitest";
import { CATEGORIES } from "./constants";
import {
  CITIES,
  DISTRICTS,
  PROVINCES,
  getCity,
  isValidLocation,
  listCities,
} from "./locations";

describe("Rwanda locations", () => {
  test("has 5 provinces and 30 districts", () => {
    expect(PROVINCES).toHaveLength(5);
    expect(DISTRICTS).toHaveLength(30);
    expect(new Set(DISTRICTS.map((d) => d.slug)).size).toBe(30);
  });

  test("treats Kigali as one city of three districts", () => {
    expect(getCity("kigali")?.districts).toEqual([
      "gasabo",
      "kicukiro",
      "nyarugenge",
    ]);
    expect(CITIES).toHaveLength(28);
    expect(listCities("kigali").map((c) => c.slug)).toEqual(["kigali"]);
    expect(listCities("western")).toHaveLength(7);
  });

  test("city slugs never collide with category slugs", () => {
    const categories = new Set(CATEGORIES.map((c) => c.id));
    expect(CITIES.filter((c) => categories.has(c.slug))).toEqual([]);
  });

  test("validates province, city and district together", () => {
    expect(isValidLocation("kigali", "kigali", "gasabo")).toBe(true);
    expect(isValidLocation("northern", "musanze")).toBe(true);
    expect(isValidLocation("southern", "musanze")).toBe(false);
    expect(isValidLocation("kigali", "kigali", "musanze")).toBe(false);
    expect(isValidLocation("kigali", "gurugram")).toBe(false);
  });
});
