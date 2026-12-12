// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createAccount, findAccount } from "./accounts";

const profile = {
  firstName: "Grâce",
  lastName: "Mbuyi",
  postName: null,
  birthDate: "2001-05-14",
  commune: "Gombe",
};

describe("comptes (maquette)", () => {
  it("crée puis retrouve un compte ; un formateur est en attente de validation", () => {
    const account = createAccount("+243899999991", "formateur", profile);
    expect(findAccount("+243899999991")).toBe(account);
    expect(account.status).toBe("en_attente");
    expect(createAccount("+243899999993", "apprenant", profile).status).toBe("actif");
  });
});
