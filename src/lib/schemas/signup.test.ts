import { describe, expect, it } from "vitest";
import {
  birthYears,
  isValidBirthDate,
  normalizeName,
  profileDefaults,
  profileSchema,
  toBirthDate,
} from "./signup";

const valid = {
  ...profileDefaults,
  firstName: "Marie-Josée",
  lastName: "N'Sele",
  birthDay: "15",
  birthMonth: "6",
  birthYear: "2000",
  commune: "Barumbu",
} as const;

const pathsOf = (values: unknown) =>
  profileSchema.safeParse(values).error?.issues.map((i) => i.path.join(".")) ?? [];

describe("normalizeName", () => {
  it("réduit les espaces et unifie les apostrophes", () => {
    expect(normalizeName("  Jean   N’Sele ")).toBe("Jean N'Sele");
  });
});

describe("birthYears", () => {
  it("va de l'année courante moins 4 jusqu'à 1940", () => {
    const years = birthYears(new Date("2026-12-12T00:00:00Z"));
    expect(years[0]).toBe(2022);
    expect(years.at(-1)).toBe(1940);
  });
});

describe("isValidBirthDate", () => {
  const now = new Date("2027-01-05T12:00:00Z");
  it.each([
    [29, 2, 2000, true],
    [29, 2, 2001, false],
    [31, 2, 2000, false],
    [31, 4, 2000, false],
    [1, 1, 2023, true],
    [1, 1, 2024, false], // après l'année courante moins 4
    [1, 1, 1939, false], // avant 1940
  ])("%i/%i/%i → %s", (d, m, y, expected) => {
    expect(isValidBirthDate(d, m, y, now)).toBe(expected);
  });
});

describe("toBirthDate", () => {
  it("assemble au format AAAA-MM-JJ", () => {
    expect(toBirthDate("5", "3", "1999")).toBe("1999-03-05");
  });
});

describe("profileSchema", () => {
  it("accepte un profil complet", () => {
    expect(profileSchema.safeParse(valid).success).toBe(true);
  });

  it("accepte « Autre ville »", () => {
    expect(profileSchema.safeParse({ ...valid, commune: "autre" }).success).toBe(true);
  });

  it.each(["<script>", "123", "a".repeat(51)])("refuse le prénom %j", (firstName) => {
    expect(pathsOf({ ...valid, firstName })).toContain("firstName");
  });

  it("accepte un prénom de 50 caractères (limite de l'API)", () => {
    expect(pathsOf({ ...valid, firstName: "a".repeat(50) })).toEqual([]);
  });

  it("exige les noms obligatoires mais pas le post-nom", () => {
    expect(pathsOf({ ...valid, firstName: " ", postName: "" })).toEqual(["firstName"]);
  });

  it("signale la première partie de date manquante", () => {
    expect(pathsOf({ ...valid, birthMonth: "" })).toEqual(["birthMonth"]);
  });

  it("refuse une date impossible (31 février)", () => {
    expect(pathsOf({ ...valid, birthDay: "31", birthMonth: "2" })).toEqual(["birthDay"]);
  });

  it("exige une commune de la liste", () => {
    expect(pathsOf({ ...valid, commune: "" })).toEqual(["commune"]);
    expect(pathsOf({ ...valid, commune: "Paris" })).toEqual(["commune"]);
  });

  it("refuse un champ inattendu (objet strict)", () => {
    expect(profileSchema.safeParse({ ...valid, role: "admin" }).success).toBe(false);
  });
});
