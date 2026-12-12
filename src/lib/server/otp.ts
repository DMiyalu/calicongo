import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { isProduction } from "@/env";
import type { Role } from "@/lib/roles";
import type { Channel } from "@/lib/schemas/identity";

/**
 * Codes à usage unique (FACTICE côté envoi, réel côté vérification) :
 * 6 chiffres tirés au hasard, stockés hachés, valables 5 minutes, 5 essais.
 */
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export type Purpose = "login" | "signup";

export interface Challenge {
  purpose: Purpose;
  channel: Channel;
  identifier: string;
  role?: Role | undefined;
  salt: string;
  hash: string;
  expiresAt: number;
  attempts: number;
}

const globalForOtp = globalThis as { __caliOtp?: Map<string, Challenge> };
const challenges = (globalForOtp.__caliOtp ??= new Map<string, Challenge>());

function digest(code: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${code}`).digest("hex");
}

function purge() {
  const now = Date.now();
  for (const [id, c] of challenges) if (c.expiresAt < now) challenges.delete(id);
}

/** Crée un défi et renvoie son id et le code en clair (à transmettre au prestataire, jamais au client). */
export function createChallenge(
  input: Omit<Challenge, "salt" | "hash" | "expiresAt" | "attempts">,
) {
  purge();
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const salt = randomBytes(16).toString("hex");
  const id = randomUUID();
  challenges.set(id, {
    ...input,
    salt,
    hash: digest(code, salt),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  });
  return { id, code };
}

export type CheckResult =
  { ok: true; challenge: Challenge } | { ok: false; reason: "code" | "expired" };

/** Vérifie le code ; le défi est détruit après succès, expiration ou trop d'essais. */
export function checkChallenge(id: string, purpose: Purpose, code: string): CheckResult {
  const challenge = challenges.get(id);
  if (!challenge || challenge.purpose !== purpose || challenge.expiresAt < Date.now()) {
    challenges.delete(id);
    return { ok: false, reason: "expired" };
  }
  challenge.attempts += 1;
  const expected = Buffer.from(challenge.hash, "hex");
  const given = Buffer.from(digest(code, challenge.salt), "hex");
  if (timingSafeEqual(expected, given)) {
    challenges.delete(id);
    return { ok: true, challenge };
  }
  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    challenges.delete(id);
    return { ok: false, reason: "expired" };
  }
  return { ok: false, reason: "code" };
}

/**
 * Envoi FACTICE. À remplacer par le prestataire SMS / e-mail.
 * En développement seulement, le code est écrit dans la console du serveur.
 */
export function deliverCode(channel: Channel, to: string, code: string): Promise<void> {
  if (!isProduction) {
    // eslint-disable-next-line no-console -- développement uniquement : pas de fournisseur SMS en local
    console.info(`[CALI OTP] ${channel} → ${to} : ${code}`);
  }
  return Promise.resolve();
}
