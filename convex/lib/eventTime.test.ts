import { describe, expect, test } from "vitest";
import { describeTimeLeft, isCheckInOpen } from "./eventTime";

const HOUR = 60 * 60 * 1000;
const start = Date.UTC(2027, 2, 27, 16);
const event = { startDate: start, endDate: start + 3 * HOUR };

describe("isCheckInOpen", () => {
  test.each([
    [-3 * HOUR, false],
    [-2 * HOUR, true],
    [0, true],
    [3 * HOUR, true],
    [3 * HOUR + 1, false],
  ])("%d ms from the start: %s", (offset, open) => {
    expect(isCheckInOpen(event, start + offset)).toBe(open);
  });
});

describe("describeTimeLeft", () => {
  test.each([
    [-50 * HOUR, "2d"],
    [-5 * HOUR, "5h"],
    [-0.5 * HOUR, "30m"],
    [HOUR, "Now"],
    [4 * HOUR, "Ended"],
  ])("%d ms from the start: %s", (offset, value) => {
    expect(describeTimeLeft(event, start + offset).value).toBe(value);
  });
});
