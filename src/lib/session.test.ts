import { describe, expect, it, vi } from "vitest";
import { createSessionToken, readSession } from "./session";

describe("session signée (HMAC)", () => {
  const session = { sub: "+243810000001", role: "apprenant" } as const;

  it("relit un jeton valide", () => {
    expect(readSession(createSessionToken(session))).toEqual(session);
  });

  it("rejette un jeton modifié côté navigateur", () => {
    const [data = "", sig = ""] = createSessionToken(session).split(".");
    const body = JSON.parse(Buffer.from(data, "base64url").toString()) as Record<string, unknown>;
    const forged = Buffer.from(JSON.stringify({ ...body, role: "formateur" })).toString(
      "base64url",
    );
    expect(readSession(`${forged}.${sig}`)).toBeNull();
  });

  it("rejette un jeton expiré", () => {
    vi.useFakeTimers();
    const token = createSessionToken(session);
    vi.advanceTimersByTime(8 * 24 * 3600 * 1000);
    expect(readSession(token)).toBeNull();
    vi.useRealTimers();
  });

  it.each([undefined, "", "abc", "abc.def", "a.b.c"])("rejette %j", (token) => {
    expect(readSession(token)).toBeNull();
  });
});
