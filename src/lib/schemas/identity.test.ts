import { describe, expect, it } from "vitest";
import {
  displayIdentifier,
  identityDefaults,
  identitySchema,
  otpCodeSchema,
  toIdentifier,
} from "./identity";

const sms = { ...identityDefaults, channel: "sms" as const, national: "812345678" };
const email = { ...identityDefaults, channel: "email" as const, email: "  Jean@CALI.cd " };

describe("identitySchema", () => {
  it("accepte un numéro congolais valide", () => {
    expect(identitySchema.safeParse(sms).success).toBe(true);
  });

  it("accepte un e-mail (normalisé)", () => {
    expect(identitySchema.safeParse(email).success).toBe(true);
  });

  it.each(["", "12", "81234567a", "8123456789", "+243812345678"])(
    "refuse le numéro %j",
    (national) => {
      expect(identitySchema.safeParse({ ...sms, national }).success).toBe(false);
    },
  );

  it.each(["pas-un-email@", "a@b", "a b@cali.cd", "jean@cali.c"])("refuse l'e-mail %j", (value) => {
    expect(identitySchema.safeParse({ ...email, email: value }).success).toBe(false);
  });

  it("refuse un champ inattendu (objet strict)", () => {
    expect(identitySchema.safeParse({ ...sms, role: "admin" }).success).toBe(false);
  });
});

describe("toIdentifier / displayIdentifier", () => {
  it("produit la forme canonique", () => {
    expect(toIdentifier(sms)).toBe("+243812345678");
    expect(toIdentifier(email)).toBe("jean@cali.cd");
  });

  it("formate pour l'affichage", () => {
    expect(displayIdentifier(sms)).toBe("+243 812345678");
  });
});

describe("otpCodeSchema", () => {
  it.each(["123456", "000000"])("accepte %s", (code) => {
    expect(otpCodeSchema.safeParse(code).success).toBe(true);
  });

  it.each(["", "12345", "1234567", "12345a", " 123456"])("refuse %j", (code) => {
    expect(otpCodeSchema.safeParse(code).success).toBe(false);
  });
});
