// @vitest-environment node
import { describe, expect, it } from "vitest";
import { profileDefaults } from "@/lib/schemas/signup";
import { accountForLogin, createAccount, findAccount } from "./accounts";

describe("comptes (factices)", () => {
  it("crée puis retrouve un compte", () => {
    const account = createAccount("+243899999991", "formateur", profileDefaults);
    expect(findAccount("+243899999991")).toBe(account);
    expect(accountForLogin("+243899999991")).toMatchObject({ role: "formateur" });
    expect(account.status).toBe("en_attente");
    expect(createAccount("+243899999993", "apprenant", profileDefaults).status).toBe("actif");
  });

  it("hors production, un inconnu entre comme apprenant de démonstration", () => {
    expect(accountForLogin("+243899999992")).toEqual({
      identifier: "+243899999992",
      role: "apprenant",
    });
  });
});
