import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

const { findAccount } = await import("./accounts");
const { mockAuthApi } = await import("./auth-api");
const { createSessionToken } = await import("@/lib/session");
const { getLearnerState, getShellUser, getUnreadChats, getUnreadNotifications, requireSpace } =
  await import("./space");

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
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("nom et initiales lus par GET /me (maquette)", async () => {
    vi.stubEnv("API_URL", "");
    const opened = await mockAuthApi.loginVerify("CE26-99001", "123456");
    const account = findAccount("CE26-99001");
    if (!account) throw new Error("compte attendu");
    account.firstName = "Grâce";
    account.lastName = "Mbuyi";
    expect(
      await getShellUser({ sub: "x", role: "apprenant", token: opened.session }, "fr"),
    ).toEqual({ name: "Grâce Mbuyi", initials: "GM" });
    expect(await getShellUser({ sub: "x", role: "apprenant" }, "fr")).toEqual({
      name: null,
      initials: null,
    });
  });

  it("session fermée par l'API : route qui efface le cookie, sans boucle", async () => {
    vi.stubEnv("API_URL", "");
    await expect(
      getShellUser({ sub: "x", role: "apprenant", token: "cali_session=mock.inconnu" }, "en"),
    ).rejects.toThrow("REDIRECT /api/session/expired?lang=en");
  });

  it("API indisponible : la session est gardée, libellé neutre", async () => {
    vi.stubEnv("API_URL", "http://localhost:4000/api/v1");
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(null, { status: 503 })));
    expect(
      await getShellUser({ sub: "x", role: "apprenant", token: "cali_session=t" }, "fr"),
    ).toEqual({ name: null, initials: null });
  });

  it("état de l'apprenant et cloche lus dans l'accueil (démonstration « inscrit »)", async () => {
    vi.stubEnv("LEARNER_HOME_DEMO", "inscrit");
    expect(await getLearnerState()).toEqual({
      status: "inscrit",
      program: "Classic",
      level: "Level 3",
    });
    expect(await getUnreadNotifications("apprenant")).toBe(1);
    expect(await getUnreadNotifications("formateur")).toBe(0);
  });

  it("apprenant sans programme", async () => {
    vi.stubEnv("LEARNER_HOME_DEMO", "sans_programme");
    expect(await getLearnerState()).toEqual({ status: "sans_programme" });
  });

  it("non-lus des Chats : somme des canaux de l'apprenant connecté, 0 sinon", async () => {
    const { resetDemoChats } = await import("@/server/learner/chats.mock");
    resetDemoChats();
    cookieValue.current = undefined;
    expect(await getUnreadChats({ sub: "x", role: "apprenant" })).toBe(0);
    expect(await getUnreadChats({ sub: "x", role: "formateur" })).toBe(0);
    cookieValue.current = createSessionToken({ sub: "x", role: "apprenant" });
    // Démo : 1 non-lu dans #général, 2 dans #classic-level-3-boston.
    expect(await getUnreadChats({ sub: "x", role: "apprenant" })).toBe(3);
  });
});
