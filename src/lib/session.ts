import { roles, type Role } from "@/lib/roles";
import { cookieName, cookieOptions, sign, verify } from "@/lib/server/signed";

/**
 * Session CALI : cookie httpOnly signé (HMAC). « Rester connecté » la garde
 * 30 jours ; sinon c'est un cookie de session du navigateur (jeton de 12 h).
 * Lu par src/proxy.ts (protection des espaces) et par les composants serveur.
 * `token` porte la paire `cali_session=…` de l'API (renvoyée dans l'en-tête Cookie) :
 * elle ne quitte jamais le serveur. Le cookie du site a un autre nom que celui de l'API
 * (`cali_session`), car les cookies de localhost sont partagés entre les ports.
 */
export const SESSION_COOKIE = cookieName("cali_web_session");
/** Durée avec « Rester connecté sur cet appareil ». */
export const SESSION_TTL = 60 * 60 * 24 * 30;
/** Durée du jeton sans « Rester connecté » (le cookie disparaît à la fermeture du navigateur). */
export const SHORT_SESSION_TTL = 60 * 60 * 12;

export interface Session {
  /** Identifiant du compte (`id` de GET /me). */
  sub: string;
  role: Role;
  /** Paire `cali_session=…` de l'API (session de la maquette sans API_URL). */
  token?: string | undefined;
}

/** Durée du jeton de session : celle de l'API si elle est plus courte. */
export function sessionTtl(remember: boolean, apiExpiresIn?: number): number {
  const max = remember ? SESSION_TTL : SHORT_SESSION_TTL;
  return apiExpiresIn && apiExpiresIn > 0 ? Math.min(max, apiExpiresIn) : max;
}

export function createSessionToken(
  session: Session,
  remember = true,
  apiExpiresIn?: number,
): string {
  return sign(
    { sub: session.sub, role: session.role, ...(session.token ? { token: session.token } : {}) },
    sessionTtl(remember, apiExpiresIn),
  );
}

export function readSession(token: string | undefined): Session | null {
  const body = verify(token);
  if (!body || typeof body.sub !== "string" || !roles.includes(body.role as Role)) return null;
  return {
    sub: body.sub,
    role: body.role as Role,
    token: typeof body.token === "string" ? body.token : undefined,
  };
}

/** Options du cookie : persistant (30 jours) ou limité à la session du navigateur. */
export function sessionCookieOptions(remember = true, apiExpiresIn?: number) {
  const options = cookieOptions(sessionTtl(true, apiExpiresIn));
  if (remember) return options;
  const { maxAge: _maxAge, ...browserSession } = options;
  return browserSession;
}
