// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { cookieOptions, sign, verify } from "./signed";

describe("jetons signés HMAC", () => {
  afterEach(() => vi.useRealTimers());

  it("relit les données d'un jeton valide", () => {
    expect(verify(sign({ sub: "x" }, 60))).toMatchObject({ sub: "x" });
  });

  it("rejette une signature modifiée", () => {
    const [data] = sign({ sub: "x" }, 60).split(".");
    expect(verify(`${data}.AAAA`)).toBeNull();
  });

  it("rejette un jeton expiré", () => {
    vi.useFakeTimers();
    const token = sign({ sub: "x" }, 60);
    vi.advanceTimersByTime(61_000);
    expect(verify(token)).toBeNull();
  });

  it.each([undefined, "", "sans-point", ".", "a.b.c"])("rejette %j", (token) => {
    expect(verify(token)).toBeNull();
  });

  it("pose des cookies httpOnly SameSite=Lax", () => {
    expect(cookieOptions(10)).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });
});
