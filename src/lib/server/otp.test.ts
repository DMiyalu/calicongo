// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkChallenge,
  consoleOtpSender,
  createChallenge,
  deliverCode,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MS,
  setOtpSender,
} from "./otp";

const input = { purpose: "login", channel: "sms", identifier: "+243812345678" } as const;
const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

describe("OTP", () => {
  afterEach(() => vi.useRealTimers());

  it("génère un code à 6 chiffres", () => {
    expect(createChallenge(input).code).toMatch(/^\d{6}$/);
  });

  it("valide le bon code une seule fois (usage unique)", () => {
    const { id, code } = createChallenge(input);
    expect(checkChallenge(id, "login", code)).toMatchObject({ ok: true });
    expect(checkChallenge(id, "login", code)).toEqual({ ok: false, reason: "expired" });
  });

  it("refuse un mauvais code sans détruire le défi", () => {
    const { id, code } = createChallenge(input);
    expect(checkChallenge(id, "login", wrong(code))).toEqual({ ok: false, reason: "code" });
    expect(checkChallenge(id, "login", code)).toMatchObject({ ok: true });
  });

  it(`détruit le défi après ${OTP_MAX_ATTEMPTS} essais`, () => {
    const { id, code } = createChallenge(input);
    for (let i = 1; i < OTP_MAX_ATTEMPTS; i++) {
      expect(checkChallenge(id, "login", wrong(code)).ok).toBe(false);
    }
    expect(checkChallenge(id, "login", wrong(code))).toEqual({ ok: false, reason: "expired" });
    expect(checkChallenge(id, "login", code)).toEqual({ ok: false, reason: "expired" });
  });

  it("expire après la durée de validité", () => {
    vi.useFakeTimers();
    const { id, code } = createChallenge(input);
    vi.advanceTimersByTime(OTP_TTL_MS + 1);
    expect(checkChallenge(id, "login", code)).toEqual({ ok: false, reason: "expired" });
  });

  it("refuse un code d'inscription utilisé pour la connexion", () => {
    const { id, code } = createChallenge({ ...input, purpose: "signup", role: "apprenant" });
    expect(checkChallenge(id, "login", code)).toEqual({ ok: false, reason: "expired" });
  });

  it("refuse un défi inconnu", () => {
    expect(checkChallenge("inconnu", "login", "123456")).toEqual({ ok: false, reason: "expired" });
  });
});

describe("OtpSender", () => {
  afterEach(() => setOtpSender(consoleOtpSender));

  it("délègue l'envoi au prestataire branché", async () => {
    const send = vi.fn(() => Promise.resolve());
    setOtpSender({ send });
    await deliverCode("email", "jean@cali.cd", "123456");
    expect(send).toHaveBeenCalledWith("email", "jean@cali.cd", "123456");
  });

  it("l'envoi factice affiche le code dans la console hors production", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await consoleOtpSender.send("sms", "+243812345678", "654321");
    expect(info).toHaveBeenCalledWith(expect.stringContaining("654321"));
  });

  it("le code est valable 10 minutes", () => {
    expect(OTP_TTL_MS).toBe(10 * 60 * 1000);
  });
});
