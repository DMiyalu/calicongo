import { describe, expect, it } from "vitest";
import { isValidBirthDate, normalizeName, profileDefaults, profileSchema } from "./signup";

const valid = {
  ...profileDefaults,
  firstName: "Marie-Josée",
  lastName: "N'Sele",
  birthDay: "15",
  birthMonth: "6",
  birthYear: "2000",
  city: "kinshasa",
  commune: "Barumbu",
} as const;

const pathsOf = (values: unknown) =>
  profileSchema.safeParse(values).error?.issues.map((i) => i.path.join(".")) ?? [];

describe("normalizeName", () => {
  it("réduit les espaces et unifie les apostrophes", () => {
    expect(normalizeName("  Jean   N’Sele ")).toBe("Jean N'Sele");
  });
});

describe("isValidBirthDate", () => {
  const now = new Date("2027-01-05T12:00:00Z");
  it.each([
    [29, 2, 2000, true],
    [29, 2, 2001, false],
    [31, 4, 2000, false],
    [5, 1, 2022, true], // 5 ans le jour même
    [6, 1, 2022, false], // 5 ans demain
    [1, 1, 1920, false], // plus de 100 ans
  ])("%i/%i/%i → %s", (d, m, y, expected) => {
    expect(isValidBirthDate(d, m, y, now)).toBe(expected);
  });
});

describe("profileSchema", () => {
  it("accepte un profil complet", () => {
    expect(profileSchema.safeParse(valid).success).toBe(true);
  });

  it.each(["<script>", "123", "a".repeat(60)])("refuse le prénom %j", (firstName) => {
    expect(pathsOf({ ...valid, firstName })).toContain("firstName");
  });

  it("exige les noms obligatoires mais pas le postnom", () => {
    expect(pathsOf({ ...valid, firstName: " ", postName: "" })).toEqual(["firstName"]);
  });

  it("signale la première partie de date manquante", () => {
    expect(pathsOf({ ...valid, birthMonth: "" })).toEqual(["birthMonth"]);
  });

  it("refuse une date impossible", () => {
    expect(pathsOf({ ...valid, birthDay: "31", birthMonth: "2" })).toEqual(["birthDay"]);
  });

  it("exige une ville puis une commune de cette ville", () => {
    expect(pathsOf({ ...valid, city: "", commune: "" })).toEqual(["city"]);
    expect(pathsOf({ ...valid, commune: "Kenya" })).toEqual(["commune"]);
  });

  it("refuse un champ inattendu (objet strict)", () => {
    expect(profileSchema.safeParse({ ...valid, role: "admin" }).success).toBe(false);
  });
});
