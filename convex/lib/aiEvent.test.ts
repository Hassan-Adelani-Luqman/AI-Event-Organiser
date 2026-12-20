import { describe, expect, test } from "vitest";
import { SYSTEM_INSTRUCTION, parseGeneratedEvent } from "./aiEvent";

const valid = {
  title: "  Kigali Product Night ",
  description: "Talks and demos from product builders in Kigali.",
  category: "tech",
  suggestedCapacity: 80,
  suggestedTicketType: "paid",
};

describe("parseGeneratedEvent", () => {
  test("accepts a well-formed response", () => {
    expect(parseGeneratedEvent(JSON.stringify(valid))).toEqual({
      ...valid,
      title: "Kigali Product Night",
    });
  });

  test("drops fields the model got wrong", () => {
    const result = parseGeneratedEvent(
      JSON.stringify({
        ...valid,
        category: "astrology",
        suggestedCapacity: -3,
        suggestedTicketType: "donation",
      })
    );
    expect(result.category).toBeUndefined();
    expect(result.suggestedCapacity).toBeUndefined();
    expect(result.suggestedTicketType).toBe("free");
  });

  test.each([
    ["not text", undefined],
    ["not JSON", "Here is your event!"],
    ["no title", JSON.stringify({ ...valid, title: "" })],
    ["an array", "[]"],
  ])("rejects %s", (_name, input) => {
    expect(() => parseGeneratedEvent(input)).toThrow(/unexpected response/);
  });
});

test("the instructions set the Rwandan context", () => {
  expect(SYSTEM_INSTRUCTION).toMatch(/Rwanda/);
  expect(SYSTEM_INSTRUCTION).toMatch(/RWF/);
});
