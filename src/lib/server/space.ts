import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NAVIGATION } from "@/config/navigation";
import type { SpaceRole } from "@/lib/roles";
import { ApiError, authApi, type Me } from "@/lib/server/auth-api";
import { readSession, SESSION_COOKIE, type Session } from "@/lib/session";
import { spaceRedirect } from "@/lib/space-guard";
import { totalUnread } from "@/lib/chats";
import { listChannels } from "@/server/learner/chats";
import { getLearnerHome } from "@/server/learner/home";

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
  /** Nom affiché, ou null si GET /me ne le donne pas (ou si l'API est indisponible). */
  name: string | null;
  initials: string | null;
}

/** Route qui efface le cookie du site puis renvoie à la connexion (src/app/api/session/expired). */
export function expiredSessionPath(locale: string): string {
  return `/api/session/expired?lang=${encodeURIComponent(locale)}`;
}

/**
 * Identité affichée dans la carte profil, lue par GET /me. Si l'API a fermé la session
 * (déconnexion partout, compte désactivé…), le cookie du site est effacé par une route
 * dédiée : un composant serveur ne peut pas le faire, et le proxy bouclerait sinon entre
 * /connexion et l'espace. Une panne de l'API garde la session (libellé neutre).
 */
export async function getShellUser(session: Session, locale: string): Promise<ShellUser> {
  const none = { name: null, initials: null };
  if (!session.token) return none;
  let me: Me;
  try {
    me = await authApi().me(session.token);
  } catch (error) {
    if (error instanceof ApiError && error.code === "UNAUTHENTICATED") {
      redirect(expiredSessionPath(locale));
    }
    return none;
  }
  const first = (me.firstName ?? me.student?.firstName ?? "").trim();
  const last = (me.lastName ?? me.student?.lastName ?? "").trim();
  const name = `${first} ${last}`.trim();
  const initials = [first, last]
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase("fr");
  return { name: name || null, initials: initials || null };
}

export type LearnerState =
  { status: "sans_programme" } | { status: "inscrit"; program: string; level: string | null };

/** État de l'apprenant (sous-titre de la carte profil), lu dans les données de l'accueil. */
export async function getLearnerState(): Promise<LearnerState> {
  const home = await getLearnerHome();
  if (home.state === "sans_programme") return { status: "sans_programme" };
  const first = home.enrollments[0];
  return home.current
    ? { status: "inscrit", program: home.current.program, level: home.current.level }
    : { status: "inscrit", program: first?.program ?? "", level: null };
}

/** Notifications non lues (cloche du header). Seul l'espace apprenant en a pour l'instant. */
export async function getUnreadNotifications(role: SpaceRole): Promise<number> {
  if (role !== "apprenant") return 0;
  return (await getLearnerHome()).unreadNotifications;
}

/** Messages de chat non lus (badge) : somme des non-lus des canaux. Apprenant seulement. */
export async function getUnreadChats(session: Session): Promise<number> {
  if (session.role !== "apprenant") return 0;
  return totalUnread(await listChannels());
}
