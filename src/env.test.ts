import { afterEach, describe, expect, it, vi } from "vitest";

describe("env", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("applique les valeurs par défaut", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_ZOLA_PROVIDER", "");
    const { env } = await import("./env");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://calicongo.org");
    expect(env.NEXT_PUBLIC_ZOLA_PROVIDER).toBe("scripted");
  });

  it("refuse une valeur invalide", async () => {
    vi.stubEnv("NEXT_PUBLIC_ZOLA_PROVIDER", "openai");
    await expect(import("./env")).rejects.toThrow(/Variables d'environnement invalides/);
  });
});
