import { ConvexError } from "convex/values";
import { describe, expect, test } from "vitest";
import { getErrorMessage } from "./utils";

describe("getErrorMessage", () => {
  test("reads a ConvexError string", () => {
    expect(getErrorMessage(new ConvexError("Event is full"), "x")).toBe(
      "Event is full"
    );
  });

  test("reads a ConvexError object message", () => {
    expect(
      getErrorMessage(new ConvexError({ message: "Nope" }), "fallback")
    ).toBe("Nope");
  });

  test("uses a plain error's message", () => {
    expect(getErrorMessage(new Error("boom"), "fallback")).toBe("boom");
  });

  test("falls back for anything else", () => {
    expect(getErrorMessage("weird", "fallback")).toBe("fallback");
    expect(getErrorMessage(new ConvexError({ code: 1 }), "fallback")).toBe(
      "fallback"
    );
  });
});
