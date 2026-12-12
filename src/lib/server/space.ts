import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NAVIGATION } from "@/config/navigation";
import type { SpaceRole } from "@/lib/roles";
import { findAccount } from "@/lib/server/accounts";
import { readSession, SESSION_COOKIE, type Session } from "@/lib/session";
import { spaceRedirect } from "@/lib/space-guard";

/**
 * Données serveur de la coque des espaces connectés. Le proxy protège déjà les
 * routes ; les layouts revérifient ici avec la même règle (src/lib/space-guard.ts).
 */

/** Session du profil `role`, sinon redirection (connexion ou espace du bon profil). */
export async function requireSpace(locale: string, role: SpaceRole): Promise<Session> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // readSession lit l'heure (expiration) : à faire au moment de la requête, pas au prérendu.
  await io();
  const session = readSession(token);
  const target = spaceRedirect(`/${locale}${NAVIGATION[role].base}`, session);
  if (target || !session) redirect(target ?? `/${locale}/connexion`);
  return session;
}

export interface ShellUser {
  /** Nom affiché, ou null tant qu'aucune source ne le fournit (GET /me à venir). */
  name: string | null;
  initials: string | null;
}

/**
 * Identité affichée dans la carte profil. En attendant GET /me, seuls les comptes de la
 * maquette (en mémoire) sont connus : sinon la carte affiche un libellé neutre.
 */
export function getShellUser(session: Session): ShellUser {
  const profile = findAccount(session.sub)?.profile;
  if (!profile) return { name: null, initials: null };
  const name = `${profile.firstName} ${profile.lastName}`.trim();
  const initials = [profile.firstName, profile.lastName]
    .map((part) => part.trim().charAt(0))
    .join("")
    .toLocaleUpperCase("fr");
  return { name: name || null, initials: initials || null };
}

export type LearnerState =
  { status: "sans_programme" } | { status: "inscrit"; program: string; level: number };

/** État de l'apprenant (sous-titre de la carte profil). Pas encore d'API : sans programme. */
export function getLearnerState(session: Session): LearnerState {
  void session;
  return { status: "sans_programme" };
}

/** Messages de chat non lus (badge). 0 tant que le module Chats n'existe pas. */
export function getUnreadChats(session: Session): number {
  void session;
  return 0;
}
