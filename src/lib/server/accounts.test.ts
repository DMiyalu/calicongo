// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createAccount, findAccount, findAccountByContact } from "./accounts";

describe("comptes (maquette)", () => {
  it("crée un compte avec un identifiant CALI, retrouvé par identifiant et par contact", () => {
    const account = createAccount("+243899999991", "Grâce", "Mbuyi");
    expect(account.identifier).toMatch(/^CE\d{2}-\d{5}$/);
    expect(account.phone).toBe("+243899999991");
    expect(account.student).toMatchObject({ firstName: "Grâce", lastName: "Mbuyi" });
    expect(findAccount(account.identifier)).toBe(account);
    expect(findAccountByContact("+243899999991")).toBe(account);
    expect(createAccount("x@cali.test", "A", "B").email).toBe("x@cali.test");
  });
});
