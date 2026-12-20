import { expect, test } from "vitest";
import { dayKey } from "./time";

test("dayKey uses the given time zone's calendar day", () => {
  // 23:00 UTC on 27 March is already 01:00 on 28 March in Kigali
  const instant = Date.UTC(2027, 2, 27, 23, 0);
  expect(dayKey(instant, "UTC")).toBe("2027-03-27");
  expect(dayKey(instant, "Africa/Kigali")).toBe("2027-03-28");
});
