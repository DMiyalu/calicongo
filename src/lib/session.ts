import { roles, type Role } from "@/lib/roles";
import { cookieName, cookieOptions, sign, verify } from "@/lib/server/signed";

/**
 * Session myCALI : cookie httpOnly signé (HMAC), durée fixe de 7 jours.
 * Lu par src/proxy.ts (protection des espaces) et par les composants serveur.
 * Avec la vraie API : remplacer par le jeton émis par le serveur d'authentification.
 */
export const SESSION_COOKIE = cookieName("cali_session");
export const SESSION_TTL = 60 * 60 * 24 * 7;

export interface Session {
  /** Identifiant canonique (+243… ou e-mail). */
  sub: string;
  role: Role;
}

export function createSessionToken(session: Session): string {
  return sign({ sub: session.sub, role: session.role }, SESSION_TTL);
}

export function readSession(token: string | undefined): Session | null {
  const body = verify(token);
  if (!body || typeof body.sub !== "string" || !roles.includes(body.role as Role)) return null;
  return { sub: body.sub, role: body.role as Role };
}

export const sessionCookieOptions = cookieOptions(SESSION_TTL);
