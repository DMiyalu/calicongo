import { roles, type Role } from "@/lib/roles";
import { cookieName, cookieOptions, sign, verify } from "@/lib/server/signed";

/**
 * Session CALI : cookie httpOnly signé (HMAC). « Rester connecté » la garde
 * 30 jours ; sinon c'est un cookie de session du navigateur (jeton de 12 h).
 * Lu par src/proxy.ts (protection des espaces) et par les composants serveur.
 * Avec la vraie API : remplacer par le jeton émis par le serveur d'authentification.
 */
export const SESSION_COOKIE = cookieName("cali_session");
/** Durée avec « Rester connecté sur cet appareil ». */
export const SESSION_TTL = 60 * 60 * 24 * 30;
/** Durée du jeton sans « Rester connecté » (le cookie disparaît à la fermeture du navigateur). */
export const SHORT_SESSION_TTL = 60 * 60 * 12;

export interface Session {
  /** Identifiant canonique (+243… ou e-mail). */
  sub: string;
  role: Role;
}

export function createSessionToken(session: Session, remember = true): string {
  return sign({ sub: session.sub, role: session.role }, remember ? SESSION_TTL : SHORT_SESSION_TTL);
}

export function readSession(token: string | undefined): Session | null {
  const body = verify(token);
  if (!body || typeof body.sub !== "string" || !roles.includes(body.role as Role)) return null;
  return { sub: body.sub, role: body.role as Role };
}

/** Options du cookie : persistant (30 jours) ou limité à la session du navigateur. */
export function sessionCookieOptions(remember = true) {
  const options = cookieOptions(SESSION_TTL);
  if (remember) return options;
  const { maxAge: _maxAge, ...browserSession } = options;
  return browserSession;
}
