// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

describe("sessionSecret", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("utilise SESSION_SECRET s'il fait au moins 32 caractères", async () => {
    vi.stubEnv("SESSION_SECRET", "s".repeat(32));
    const { sessionSecret } = await import("./env.server");
    expect(sessionSecret()).toBe("s".repeat(32));
  });

  it("refuse un secret absent ou trop court en production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "court");
    const { sessionSecret } = await import("./env.server");
    expect(() => sessionSecret()).toThrow(/SESSION_SECRET/);
  });

  it("garde une clé de développement hors production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("SESSION_SECRET", "");
    const { sessionSecret } = await import("./env.server");
    expect(sessionSecret()).toMatch(/dev-only/);
  });
});
