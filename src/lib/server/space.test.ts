import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieValue = vi.hoisted(() => ({ current: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: () => (cookieValue.current ? { value: cookieValue.current } : undefined),
    }),
}));
vi.mock("next/cache", () => ({ io: () => Promise.resolve() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

const { createAccount } = await import("./accounts");
const { createSessionToken } = await import("@/lib/session");
const { getLearnerState, getShellUser, getUnreadChats, requireSpace } = await import("./space");

describe("requireSpace", () => {
  beforeEach(() => {
    cookieValue.current = undefined;
  });

  it("sans session : connexion avec retour vers l'espace", async () => {
    await expect(requireSpace("fr", "apprenant")).rejects.toThrow(
      `REDIRECT /fr/connexion?next=${encodeURIComponent("/fr/apprenant")}`,
    );
  });

  it("autre profil : redirige vers son propre espace", async () => {
    cookieValue.current = createSessionToken({ sub: "x", role: "formateur" });
    await expect(requireSpace("en", "apprenant")).rejects.toThrow("REDIRECT /en/formateur");
  });

  it("bon profil : renvoie la session", async () => {
    cookieValue.current = createSessionToken({ sub: "x", role: "apprenant" });
    await expect(requireSpace("fr", "apprenant")).resolves.toMatchObject({ role: "apprenant" });
  });
});

describe("données de la coque", () => {
  it("nom et initiales depuis le compte connu, sinon null", () => {
    createAccount("+243810000099", "apprenant", {
      firstName: "Grâce",
      lastName: "Mbuyi",
      postName: null,
      birthDate: "2000-01-01",
      commune: "Gombe",
    });
    expect(getShellUser({ sub: "+243810000099", role: "apprenant" })).toEqual({
      name: "Grâce Mbuyi",
      initials: "GM",
    });
    expect(getShellUser({ sub: "inconnu", role: "apprenant" })).toEqual({
      name: null,
      initials: null,
    });
  });

  it("apprenant sans programme et aucun message non lu tant que les modules manquent", () => {
    const session = { sub: "x", role: "apprenant" } as const;
    expect(getLearnerState(session)).toEqual({ status: "sans_programme" });
    expect(getUnreadChats(session)).toBe(0);
  });
});
