/**
 * Session FACTICE de l'espace myCALI.
 * À remplacer par une vraie authentification (OTP SMS, jeton signé côté serveur).
 */
export const SESSION_COOKIE = "cali_session";

export const roles = ["apprenant", "formateur", "entreprise"] as const;
export type Role = (typeof roles)[number];

export interface Session {
  role: Role;
  identifier: string;
}

export function encodeSession(session: Session): string {
  return encodeURIComponent(JSON.stringify(session));
}

export function decodeSession(value: string | undefined): Session | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as Partial<Session>;
    if (parsed.role && roles.includes(parsed.role) && typeof parsed.identifier === "string") {
      return { role: parsed.role, identifier: parsed.identifier };
    }
  } catch {
    // cookie illisible : pas de session
  }
  return null;
}
