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

const { completeSignup, requestCode, signOut, verifyLoginCode, verifySignupCode } =
  await import("./auth");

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
  it("n'impose aucune limite de tentatives", async () => {
    for (let i = 0; i < 10; i++) {
      expect(await requestCode("login", phone)).toMatchObject({ ok: true });
    }
  });

  it("signale un numéro ou un e-mail au mauvais format", async () => {
    expect(await requestCode("login", { ...phone, national: "8123" })).toEqual({ error: "phone" });
    expect(await requestCode("login", { ...phone, channel: "email", email: "jean@cali" })).toEqual({
      error: "email",
    });
  });

  it("accepte n'importe quel code de 6 chiffres et ouvre l'espace apprenant", async () => {
    await requestCode("login", phone);
    await expect(verifyLoginCode("fr", "123456", "")).rejects.toThrow("REDIRECT /apprenant");
  });

  it("refuse un code au mauvais format, et un code sans demande préalable", async () => {
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "expired" });
    await requestCode("login", phone);
    expect(await verifyLoginCode("fr", "12a456", "")).toEqual({ error: "code" });
  });

  it("création de compte : code, informations, puis espace du rôle", async () => {
    const formateur = { ...phone, national: "899000111" };
    await requestCode("signup", formateur, "formateur");
    expect(await verifySignupCode("fr", "654321", "")).toEqual({ ok: true });
    await expect(completeSignup("fr", profile, "")).rejects.toThrow("REDIRECT /formateur");
  });
});

describe("avec API_URL", () => {
  const user = { id: "usr_42", role: "apprenant", status: "actif" };
  let calls: { url: string; init: RequestInit | undefined }[];

  function api(routes: Record<string, [number, unknown?]>) {
    vi.stubEnv("API_URL", "https://api.test/v1");
    calls = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        calls.push({ url, init });
        const [status, body] = routes[url.replace("https://api.test/v1", "")] ?? [500];
        return Promise.resolve(
          new Response(body === undefined ? null : JSON.stringify(body), { status }),
        );
      }),
    );
  }

  it("connexion : send → verify → session portant le jeton de l'API", async () => {
    api({
      "/auth/otp/send": [200, { requestId: "req_1", expiresIn: 600, resendIn: 30 }],
      "/auth/otp/verify": [
        200,
        { status: "authenticated", accessToken: "jwt_abc", expiresIn: 3600, user },
      ],
    });
    expect(await requestCode("login", phone, undefined, true, "en")).toEqual({
      ok: true,
      resendIn: 30,
    });
    await expect(verifyLoginCode("fr", "123456", "")).rejects.toThrow("REDIRECT /apprenant");
    expect(bodyOf(calls[1]?.init?.body)).toEqual({
      requestId: "req_1",
      code: "123456",
      remember: true,
    });
    expect(readSession(jar.get(SESSION_COOKIE))).toEqual({
      sub: "usr_42",
      role: "apprenant",
      token: "jwt_abc",
    });
  });

  it("informe quand aucun compte n'existe pour ce numéro", async () => {
    api({ "/auth/otp/send": [404, { error: "account_not_found" }] });
    expect(await requestCode("login", phone)).toEqual({ error: "noAccount" });
  });

  it("code faux, code expiré, API en panne", async () => {
    api({
      "/auth/otp/send": [200, { requestId: "req_1", expiresIn: 600, resendIn: 45 }],
      "/auth/otp/verify": [400, { error: "invalid_code" }],
    });
    await requestCode("login", phone);
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "code" });
    api({
      "/auth/otp/send": [200, { requestId: "req_1", expiresIn: 600, resendIn: 45 }],
      "/auth/otp/verify": [410, { error: "code_expired" }],
    });
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "expired" });
    api({});
    expect(await requestCode("login", phone)).toEqual({ error: "unavailable" });
  });

  it("création : signup_required → register avec le jeton d'inscription", async () => {
    api({
      "/auth/otp/send": [200, { requestId: "req_9", expiresIn: 600, resendIn: 45 }],
      "/auth/otp/verify": [
        200,
        { status: "signup_required", signupToken: "sgn_9", expiresIn: 900 },
      ],
      "/auth/register": [
        201,
        {
          status: "authenticated",
          accessToken: "jwt_new",
          expiresIn: 3600,
          user: { ...user, role: "entreprise" },
        },
      ],
    });
    await requestCode("signup", phone, "entreprise");
    expect(bodyOf(calls[0]?.init?.body)).toMatchObject({
      purpose: "signup",
      role: "entreprise",
      destination: "+243812345678",
    });
    expect(await verifySignupCode("fr", "123456", "")).toEqual({ ok: true });
    await expect(completeSignup("fr", profile, "")).rejects.toThrow("REDIRECT /entreprise");
    const register = calls[2];
    expect(new Headers(register?.init?.headers).get("authorization")).toBe("Bearer sgn_9");
    expect(bodyOf(register?.init?.body)).toEqual({
      firstName: "Grâce",
      lastName: "Mbuyi",
      postName: null,
      birthDate: "2001-05-14",
      commune: "Gombe",
    });
  });

  it("déconnexion : POST /auth/logout avec le jeton, puis cookie supprimé", async () => {
    api({
      "/auth/otp/send": [200, { requestId: "req_1", expiresIn: 600, resendIn: 45 }],
      "/auth/otp/verify": [
        200,
        { status: "authenticated", accessToken: "jwt_abc", expiresIn: 3600, user },
      ],
      "/auth/logout": [204],
    });
    await requestCode("login", phone);
    await verifyLoginCode("fr", "123456", "").catch(() => undefined);
    await expect(signOut("fr")).rejects.toThrow("REDIRECT /connexion");
    expect(new Headers(calls[2]?.init?.headers).get("authorization")).toBe("Bearer jwt_abc");
    expect(jar.has(SESSION_COOKIE)).toBe(false);
  });
});
