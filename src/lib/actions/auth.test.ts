// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** Cookies en mémoire à la place de next/headers. */
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
      set: (name: string, value: string) => jar.set(name, value),
    }),
}));
const redirect = vi.hoisted(() =>
  vi.fn(({ href }: { href: string }) => {
    throw new Error(`REDIRECT ${href}`);
  }),
);
vi.mock("@/i18n/navigation", () => ({ redirect }));

const { requestCode, verifyLoginCode } = await import("./auth");

const phone = { channel: "sms", country: "CD", national: "812345678", email: "" } as const;

beforeEach(() => {
  jar.clear();
  redirect.mockClear();
});

describe("connexion (mode maquette)", () => {
  it("n'impose aucune limite de tentatives", async () => {
    for (let i = 0; i < 10; i++) {
      expect(await requestCode("login", phone)).toMatchObject({ ok: true });
    }
  });

  it("signale un numéro au mauvais format", async () => {
    expect(await requestCode("login", { ...phone, national: "8123" })).toEqual({ error: "phone" });
    expect(await requestCode("login", { ...phone, channel: "email", email: "jean@cali" })).toEqual({
      error: "email",
    });
  });

  it("accepte n'importe quel code de 6 chiffres et ouvre l'espace apprenant", async () => {
    await requestCode("login", phone);
    await expect(verifyLoginCode("fr", "123456", "")).rejects.toThrow("REDIRECT /apprenant");
  });

  it("refuse un code au mauvais format", async () => {
    await requestCode("login", phone);
    expect(await verifyLoginCode("fr", "12a456", "")).toEqual({ error: "code" });
  });

  it("demande un nouveau code sans ticket", async () => {
    expect(await verifyLoginCode("fr", "123456", "")).toEqual({ error: "expired" });
  });
});
