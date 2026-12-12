import { describe, expect, it } from "vitest";
import { identifierSchema, loginDefaults, loginSchema } from "./login";

describe("identifierSchema", () => {
  it.each(["+243810000001", "0810000001", "810000001", "081 000 0001", "jean@cali.cd"])(
    "accepte %s",
    (value) => expect(identifierSchema.safeParse(value).success).toBe(true),
  );

  it.each(["", "12345", "+33612345678", "0710000001", "pas-un-email@"])("refuse %j", (value) =>
    expect(identifierSchema.safeParse(value).success).toBe(false),
  );
});

describe("loginSchema", () => {
  const valid = { ...loginDefaults, identifier: "0810000001" };

  it("accepte une connexion OTP", () => {
    expect(loginSchema.safeParse(valid).success).toBe(true);
  });

  it("exige 6 caractères pour un mot de passe", () => {
    const result = loginSchema.safeParse({ ...valid, method: "password", password: "abc" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["password"]);
  });

  it("refuse un rôle inconnu", () => {
    expect(loginSchema.safeParse({ ...valid, role: "admin" }).success).toBe(false);
  });
});
