import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Jetons signés HMAC-SHA256 (`<données base64url>.<signature base64url>`) pour
 * les cookies : toute modification côté navigateur invalide la signature.
 * Les données sont lisibles (pas chiffrées) : n'y mettre aucun secret.
 */
/** Clé de développement uniquement : le proxy et les actions serveur doivent partager la même. */
const DEV_SECRET = "cali-dev-only-secret-never-used-in-production";

function secret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return fromEnv;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET manquant ou trop court (32 caractères minimum).");
  }
  return DEV_SECRET;
}

function mac(data: string): Buffer {
  return createHmac("sha256", secret()).update(data).digest();
}

export function sign(payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = Buffer.from(JSON.stringify(body)).toString("base64url");
  return `${data}.${mac(data).toString("base64url")}`;
}

/** Données du jeton si la signature est bonne et qu'il n'a pas expiré, sinon `null`. */
export function verify(token: string | undefined): Record<string, unknown> | null {
  if (!token || token.length > 2048) return null;
  const [data, signature, extra] = token.split(".");
  if (!data || !signature || extra !== undefined) return null;
  const expected = mac(data);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const body = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as Record<
      string,
      unknown
    >;
    if (typeof body.exp !== "number" || body.exp < Date.now() / 1000) return null;
    return body;
  } catch {
    return null;
  }
}

const secure = process.env.NODE_ENV === "production";

/** Nom de cookie : préfixe `__Host-` en production (HTTPS, domaine exact, path=/). */
export function cookieName(base: string): string {
  return secure ? `__Host-${base}` : base;
}

export function cookieOptions(maxAge: number) {
  return { httpOnly: true, secure, sameSite: "lax" as const, path: "/", maxAge };
}
