import { describe, expect, test } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  test("joins plain values", () => {
    expect(toCsv([["Name", "Email"], ["Ada", "ada@example.com"]])).toBe(
      "Name,Email\r\nAda,ada@example.com"
    );
  });

  test("quotes commas, quotes and line breaks", () => {
    expect(toCsv([["Smith, Ada", 'Says "hi"', "two\nlines"]])).toBe(
      '"Smith, Ada","Says ""hi""","two\nlines"'
    );
  });

  test("neutralises values a spreadsheet would run as formulas", () => {
    expect(toCsv([["=HYPERLINK(\"x\")", "+1", "-2", "@SUM(A1)"]])).toBe(
      `"'=HYPERLINK(""x"")",'+1,'-2,'@SUM(A1)`
    );
  });

  test("writes empty cells for missing values", () => {
    expect(toCsv([["a", undefined, null, 3]])).toBe("a,,,3");
  });
});
