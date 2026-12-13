import { describe, expect, it } from "vitest";
import { signPayload, verifySignature } from "./signature";

const SECRET = "s".repeat(40);
const BODY = '{"providerRef":"p1","reference":"r1","status":"succeeded"}';
const NOW = new Date("2026-12-13T10:00:00Z");

describe("signature des webhooks", () => {
  it("accepte une signature correcte et récente", () => {
    expect(verifySignature(SECRET, BODY, signPayload(SECRET, BODY, NOW), NOW)).toBe(true);
  });

  it("refuse un corps modifié, un autre secret ou un en-tête absent", () => {
    const header = signPayload(SECRET, BODY, NOW);
    expect(verifySignature(SECRET, BODY.replace("succeeded", "failed"), header, NOW)).toBe(false);
    expect(verifySignature("x".repeat(40), BODY, header, NOW)).toBe(false);
    expect(verifySignature(SECRET, BODY, null, NOW)).toBe(false);
    expect(verifySignature(SECRET, BODY, "t=abc,v1=zz", NOW)).toBe(false);
  });

  it("refuse une signature trop ancienne (rejeu)", () => {
    const old = signPayload(SECRET, BODY, new Date(NOW.getTime() - 10 * 60_000));
    expect(verifySignature(SECRET, BODY, old, NOW)).toBe(false);
  });
});
