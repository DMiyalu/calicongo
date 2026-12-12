import { describe, expect, it } from "vitest";
import { registrationDefaults, registrationSchema } from "./registration";

const valid = { ...registrationDefaults, payerPhone: "81 234 5678" };

describe("registrationSchema", () => {
  it("accepte une inscription mobile money valide", () => {
    expect(registrationSchema.safeParse(valid).success).toBe(true);
  });

  it.each(["", "0812345678", "712345678"])("refuse le numéro payeur %j", (payerPhone) => {
    expect(registrationSchema.safeParse({ ...valid, payerPhone }).success).toBe(false);
  });

  it("n'exige pas de numéro pour un paiement par carte", () => {
    expect(registrationSchema.safeParse({ ...valid, method: "card", payerPhone: "" }).success).toBe(
      true,
    );
  });

  it("refuse une vacation complète", () => {
    expect(registrationSchema.safeParse({ ...valid, slot: "h12" }).success).toBe(false);
  });

  it("refuse un campus inconnu", () => {
    expect(registrationSchema.safeParse({ ...valid, campus: "paris" }).success).toBe(false);
  });
});
