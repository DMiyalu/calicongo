import { describe, expect, it } from "vitest";
import {
  cleanNationalNumber,
  countries,
  isValidNationalNumber,
  pastedNationalNumber,
} from "./countries";

describe("countries", () => {
  it("garde l'ordre de la spec, RD Congo en premier", () => {
    expect(countries.map((c) => c.iso)).toEqual([
      "CD",
      "CG",
      "AO",
      "ZM",
      "RW",
      "BI",
      "UG",
      "ZA",
      "BE",
      "FR",
      "GB",
      "US",
    ]);
  });

  it("ne garde que les chiffres, au maximum du pays", () => {
    expect(cleanNationalNumber("CD", "81 a2-345 67899")).toBe("812345678");
    expect(cleanNationalNumber("BI", "791234567")).toBe("79123456");
  });

  it.each([
    ["+243 81 234 5678", "812345678"],
    ["00243812345678", "812345678"],
    ["081 234 567", "081234567"],
  ])("collage %j → %j", (raw, expected) => {
    expect(pastedNationalNumber("CD", raw)).toBe(expected);
  });

  it("vérifie la longueur selon le pays", () => {
    expect(isValidNationalNumber("CD", "812345678")).toBe(true);
    expect(isValidNationalNumber("CD", "81234567")).toBe(false);
    expect(isValidNationalNumber("BE", "47012345")).toBe(true);
    expect(isValidNationalNumber("BE", "470123456")).toBe(true);
    expect(isValidNationalNumber("GB", "740012345")).toBe(false);
  });
});
