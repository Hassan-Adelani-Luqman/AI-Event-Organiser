import { describe, expect, test } from "vitest";
import {
  formatRwandanPhone,
  formatRwandanPhoneLocal,
  normalizeRwandanPhone,
} from "./phone";

describe("normalizeRwandanPhone", () => {
  test.each([
    "0788 123 456",
    "0788123456",
    "788123456",
    "+250 788 123 456",
    "250788123456",
    "(+250) 788-123-456",
  ])("accepts %j", (input) => {
    expect(normalizeRwandanPhone(input)).toBe("+250788123456");
  });

  test.each(["", "12345", "0688123456", "+254712345678", "07881234567"])(
    "rejects %j",
    (input) => {
      expect(normalizeRwandanPhone(input)).toBeNull();
    }
  );
});

test("formatRwandanPhone groups the digits", () => {
  expect(formatRwandanPhone("+250788123456")).toBe("+250 788 123 456");
});

test("formatRwandanPhoneLocal writes the local form", () => {
  expect(formatRwandanPhoneLocal("+250788123456")).toBe("0788 123 456");
});
