import { describe, expect, it } from "vitest";
import { formatHour, isoToDate } from "./dates";

describe("dates", () => {
  it("fixe une date ISO à midi UTC", () => {
    expect(isoToDate("2027-01-05").toISOString()).toBe("2027-01-05T12:00:00.000Z");
  });

  it.each([
    [6, 0, "fr", "6 h 00"],
    [18, 30, "fr", "18 h 30"],
    [6, 0, "en", "6:00 AM"],
    [12, 5, "en", "12:05 PM"],
    [0, 0, "en", "12:00 AM"],
  ] as const)("formatHour(%i, %i, %s) = %s", (h, m, locale, expected) => {
    expect(formatHour(h, m, locale)).toBe(expected);
  });
});
