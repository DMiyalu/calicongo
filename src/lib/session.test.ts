import { describe, expect, it } from "vitest";
import { decodeSession, encodeSession } from "./session";

describe("session (factice)", () => {
  it("relit une session encodée", () => {
    const session = { role: "apprenant", identifier: "0810000001" } as const;
    expect(decodeSession(encodeSession(session))).toEqual(session);
  });

  it.each([
    undefined,
    "",
    "pas-du-json",
    encodeURIComponent(JSON.stringify({ role: "admin", identifier: "x" })),
    encodeURIComponent(JSON.stringify({ role: "apprenant" })),
    encodeURIComponent(JSON.stringify({ role: "apprenant", identifier: 42 })),
  ])("rejette un cookie invalide (%j)", (value) => {
    expect(decodeSession(value)).toBeNull();
  });

  it("ne conserve que les champs attendus", () => {
    const forged = encodeURIComponent(
      JSON.stringify({ role: "formateur", identifier: "a@b.cd", isAdmin: true }),
    );
    expect(decodeSession(forged)).toEqual({ role: "formateur", identifier: "a@b.cd" });
  });
});
