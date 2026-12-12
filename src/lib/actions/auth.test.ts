// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readSession, SESSION_COOKIE } from "@/lib/session";

/** Cookies en mémoire à la place de next/headers. */
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
      set: (name: string, value: string) => (value ? jar.set(name, value) : jar.delete(name)),
    }),
}));
const redirect = vi.hoisted(() =>
  vi.fn(({ href }: { href: string }) => {
    throw new Error(`REDIRECT ${href}`);
  }),
);
vi.mock("@/i18n/navigation", () => ({ redirect }));

const {
  completeSignup,
  confirmEmail,
  recoverIdentifier,
  requestLoginCode,
  requestSignupCode,
  signOut,
  verifyLoginCode,
  verifySignupCode,
} = await import("./auth");

const bodyOf = (body: BodyInit | null | undefined) => JSON.parse(body as string) as unknown;

const phone = { channel: "sms", country: "CD", national: "812345678", email: "" } as const;
const profile = {
  firstName: " Grâce ",
  lastName: "Mbuyi",
  postName: "",
  birthDay: "14",
  birthMonth: "5",
  birthYear: "2001",
  commune: "Gombe",
};

beforeEach(() => {
  jar.clear();
  redirect.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("maquette (sans API_URL)", () => {
  // Indépendant de l'environnement : `pnpm check` tourne aussi avec API_URL défini.
  beforeEach(() => vi.stubEnv("API_URL", ""));

  it("n'impose aucune limite de tentatives", async () => {
    for (let i = 0; i < 10; i++) {
      expect(await requestLoginCode("CE27-00042")).toMatchObject({ ok: true, resendIn: 60 });
    }
  });

  it("signale un identifiant, un numéro ou un e-mail au mauvais format", async () => {
    expect(await requestLoginCode("+243812345678")).toEqual({ error: "caliId" });
    expect(await requestSignupCode({ ...phone, national: "8123" }, "apprenant")).toEqual({
      error: "phone",
    });
    expect(
      await requestSignupCode({ ...phone, channel: "email", email: "jean@cali" }, "apprenant"),
    ).toEqual({ error: "email" });
  });

  it("refuse les profils qui ne peuvent pas encore s'inscrire", async () => {
    expect(await requestSignupCode(phone, "formateur")).toEqual({ error: "invalid" });
    expect(await requestSignupCode(phone, "entreprise")).toEqual({ error: "invalid" });
  });

  it("connexion : tout code de 6 chiffres ouvre l'espace apprenant", async () => {
    await requestLoginCode("ce27 00042");
    await expect(verifyLoginCode("fr", "123456", "")).rejects.toThrow("REDIRECT /apprenant");
    expect(readSession(jar.get(SESSION_COOKIE))?.token).toMatch(/^cali_session=mock\./);
  });

  it("refuse un code au mauvais format, et un code sans demande préalable", async () => {
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "expired" });
    await requestLoginCode("CE27-00042");
    expect(await verifyLoginCode("fr", "12a456", "")).toEqual({ error: "code" });
  });

  it("création de compte : code, informations, identifiant, puis contact déjà inscrit", async () => {
    const contact = { ...phone, national: "899000111" };
    await requestSignupCode(contact, "apprenant");
    expect(await verifySignupCode("654321")).toEqual({ ok: true });
    const done = await completeSignup("fr", profile, "");
    expect(done).toMatchObject({ ok: true, href: "/apprenant" });
    expect(done.identifier).toMatch(/^CE\d{2}-\d{5}$/);
    expect(readSession(jar.get(SESSION_COOKIE))?.role).toBe("apprenant");

    jar.clear();
    await requestSignupCode(contact, "apprenant");
    expect(await verifySignupCode("654321")).toEqual({ ok: true, existing: done.identifier });
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });
});

describe("avec API_URL", () => {
  const base = "http://localhost:4000/api/v1";
  const session = "cali_session=tok_abc";
  const opened = {
    identifier: "CE27-00042",
    expiresAt: new Date(Date.now() + 3600e3).toISOString(),
  };
  const student = { id: "stu_1", firstName: "Grâce", lastName: "Mbuyi" };
  const me = (roles: string[], withStudent = true) => ({
    id: "usr_42",
    identifier: "CE27-00042",
    roles: roles.map((role) => ({ role, campusId: null })),
    student: withStudent ? student : null,
  });
  let calls: { path: string; init: RequestInit | undefined }[];

  type Route = [number, unknown?, Record<string, string>?];
  function api(routes: Record<string, Route>) {
    vi.stubEnv("API_URL", base);
    calls = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        const path = url.replace(base, "");
        calls.push({ path, init });
        const [status, body, headers = {}] = routes[`${init?.method ?? "GET"} ${path}`] ?? [500];
        return Promise.resolve(
          new Response(body === undefined ? null : JSON.stringify(body), { status, headers }),
        );
      }),
    );
  }
  const withCookie: Record<string, string> = { "Set-Cookie": `${session}; Path=/; HttpOnly` };
  const call = (path: string) => calls.find((c) => c.path === path);

  it("connexion : code → vérification → GET /me → session portant la paire de l'API", async () => {
    api({
      "POST /auth/login/code": [204],
      "POST /auth/login/code/verify": [200, opened, withCookie],
      "GET /me": [200, me(["STUDENT"])],
    });
    expect(await requestLoginCode("ce2700042", false)).toEqual({ ok: true, resendIn: 60 });
    expect(bodyOf(call("/auth/login/code")?.init?.body)).toEqual({ identifier: "CE27-00042" });
    await expect(verifyLoginCode("fr", "012345", "")).rejects.toThrow("REDIRECT /apprenant");
    expect(bodyOf(call("/auth/login/code/verify")?.init?.body)).toEqual({
      identifier: "CE27-00042",
      code: "012345",
    });
    expect(new Headers(call("/me")?.init?.headers).get("cookie")).toBe(session);
    expect(readSession(jar.get(SESSION_COOKIE))).toEqual({
      sub: "usr_42",
      role: "apprenant",
      token: session,
    });
  });

  it("formateur et entreprise ouvrent leur espace", async () => {
    api({
      "POST /auth/login/code": [204],
      "POST /auth/login/code/verify": [200, opened, withCookie],
      "GET /me": [200, me(["TEACHER"], false)],
    });
    await requestLoginCode("CE27-00042");
    await expect(verifyLoginCode("fr", "123456", "")).rejects.toThrow("REDIRECT /formateur");
  });

  it.each([
    ["parent", me(["STUDENT"], false)],
    ["personnel", me(["ADMIN"], false)],
  ])("compte %s : aucun espace, session de l'API refermée", async (_, profileOfMe) => {
    api({
      "POST /auth/login/code": [204],
      "POST /auth/login/code/verify": [200, opened, withCookie],
      "GET /me": [200, profileOfMe],
      "POST /auth/logout": [204],
    });
    await requestLoginCode("CE27-00042");
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "noSpace" });
    expect(new Headers(call("/auth/logout")?.init?.headers).get("cookie")).toBe(session);
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });

  it("code faux, code expiré, trop d'essais, API en panne", async () => {
    api({
      "POST /auth/login/code": [204],
      "POST /auth/login/code/verify": [401, { code: "OTP_INVALID" }],
    });
    await requestLoginCode("CE27-00042");
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "code" });
    api({ "POST /auth/login/code/verify": [401, { code: "OTP_EXPIRED" }] });
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "expired" });
    api({ "POST /auth/login/code": [429, { code: "RATE_LIMITED", retryAfter: 37 }] });
    expect(await requestLoginCode("CE27-00042")).toEqual({ error: "tooMany", retryAfter: 37 });
    api({});
    expect(await requestLoginCode("CE27-00042")).toEqual({ error: "unavailable" });
  });

  it("création : contact déjà inscrit → identifiant proposé, aucune session", async () => {
    api({
      "POST /auth/signup/code": [204],
      "POST /auth/signup/verify": [200, { status: "existing", identifier: "CE27-00042" }],
    });
    await requestSignupCode(phone, "apprenant");
    expect(bodyOf(calls[0]?.init?.body)).toEqual({ phone: "+243812345678" });
    expect(await verifySignupCode("123456")).toEqual({ ok: true, existing: "CE27-00042" });
    expect(bodyOf(calls[1]?.init?.body)).toEqual({ phone: "+243812345678", code: "123456" });
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });

  it("création : complete (prénom et nom), puis fiche complétée par PATCH", async () => {
    api({
      "POST /auth/signup/code": [204],
      "POST /auth/signup/verify": [200, { status: "verified", signupToken: "sgn_9" }],
      "POST /auth/signup/complete": [201, opened, withCookie],
      "GET /me": [200, me(["STUDENT"])],
      "PATCH /me/students/stu_1": [200, student],
    });
    await requestSignupCode({ ...phone, channel: "email", email: " Jean@CALI.cd " }, "apprenant");
    expect(bodyOf(calls[0]?.init?.body)).toEqual({ email: "jean@cali.cd" });
    expect(await verifySignupCode("123456")).toEqual({ ok: true });
    expect(await completeSignup("fr", profile, "/fr/inscription/cours?programme=classic")).toEqual({
      ok: true,
      identifier: "CE27-00042",
      href: "/inscription/cours?programme=classic",
    });
    expect(bodyOf(call("/auth/signup/complete")?.init?.body)).toEqual({
      signupToken: "sgn_9",
      firstName: "Grâce",
      lastName: "Mbuyi",
    });
    expect(bodyOf(call("/me/students/stu_1")?.init?.body)).toEqual({
      birthDate: "2001-05-14",
      city: "Kinshasa",
      commune: "Gombe",
    });
    expect(readSession(jar.get(SESSION_COOKIE))?.token).toBe(session);
  });

  it("création : « Autre ville » n'envoie ni ville ni commune ; un PATCH en échec garde la session", async () => {
    api({
      "POST /auth/signup/code": [204],
      "POST /auth/signup/verify": [200, { status: "verified", signupToken: "sgn_9" }],
      "POST /auth/signup/complete": [201, opened, withCookie],
      "GET /me": [200, me(["STUDENT"])],
      "PATCH /me/students/stu_1": [400, { code: "VALIDATION_FAILED" }],
    });
    await requestSignupCode(phone, "apprenant");
    await verifySignupCode("123456");
    const done = await completeSignup(
      "fr",
      { ...profile, commune: "autre", postName: "Kabedi" },
      "",
    );
    expect(done).toMatchObject({ ok: true, identifier: "CE27-00042" });
    expect(bodyOf(call("/me/students/stu_1")?.init?.body)).toEqual({
      birthDate: "2001-05-14",
      postName: "Kabedi",
    });
    expect(jar.has(SESSION_COOKIE)).toBe(true);
  });

  it("création : jeton d'inscription expiré, contact pris entre-temps", async () => {
    api({
      "POST /auth/signup/code": [204],
      "POST /auth/signup/verify": [200, { status: "verified", signupToken: "sgn_9" }],
      "POST /auth/signup/complete": [401, { code: "TOKEN_INVALID" }],
    });
    await requestSignupCode(phone, "apprenant");
    await verifySignupCode("123456");
    expect(await completeSignup("fr", profile, "")).toEqual({ error: "expired" });
    api({ "POST /auth/signup/complete": [409, { code: "CONTACT_TAKEN" }] });
    expect(await completeSignup("fr", profile, "")).toEqual({ error: "contactTaken" });
  });

  it("identifiant oublié : réponse neutre ; lien d'e-mail expiré", async () => {
    api({
      "POST /auth/identifier/recover": [204],
      "POST /auth/email/verify": [401, { code: "TOKEN_INVALID" }],
    });
    expect(await recoverIdentifier(phone)).toEqual({ ok: true });
    expect(bodyOf(calls[0]?.init?.body)).toEqual({ phone: "+243812345678" });
    expect(await confirmEmail("abc")).toEqual({ error: "linkExpired" });
  });

  it("déconnexion : POST /auth/logout avec la paire de session, puis cookie supprimé", async () => {
    api({
      "POST /auth/login/code": [204],
      "POST /auth/login/code/verify": [200, opened, withCookie],
      "GET /me": [200, me(["STUDENT"])],
      "POST /auth/logout": [204],
    });
    await requestLoginCode("CE27-00042");
    await verifyLoginCode("fr", "123456", "").catch(() => undefined);
    await expect(signOut("fr")).rejects.toThrow("REDIRECT /connexion");
    expect(new Headers(call("/auth/logout")?.init?.headers).get("cookie")).toBe(session);
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });
});
