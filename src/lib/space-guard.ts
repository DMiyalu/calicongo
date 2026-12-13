import { NAVIGATION } from "@/config/navigation";
import { routing } from "@/i18n/routing";
import { isSpaceRole, type SpaceRole } from "@/lib/roles";

/**
 * Garde d'accès COMMUNE aux espaces connectés, utilisée par src/proxy.ts et par les
 * layouts des espaces (src/lib/server/space.ts). Fichier neutre (pas d'API serveur).
 */

const locales = routing.locales.join("|");
// Motif construit depuis des constantes du code (locales), jamais depuis la requête.
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const spacePath = new RegExp(`^/(${locales})/([a-z]+)(/[^?#]*)?$`);

export interface SpaceMatch {
  lang: string;
  role: SpaceRole;
}

/** Espace visé par un chemin préfixé par la locale (`/fr/apprenant/cours`), ou null. */
export function matchSpace(pathname: string): SpaceMatch | null {
  const m = spacePath.exec(pathname);
  const [, lang = "", role = ""] = m ?? [];
  return m && isSpaceRole(role) ? { lang, role } : null;
}

/**
 * Redirection à appliquer pour un chemin d'espace, ou null si l'accès est permis :
 * - sans session : connexion, avec `next` pour revenir à la page demandée ;
 * - espace d'un autre profil : base de son propre espace ;
 * - rubrique absente de la configuration du profil (menu ou pages hors menu) : base de
 *   son espace.
 */
export function spaceRedirect(
  pathname: string,
  session: { role: SpaceRole } | null,
  search = "",
): string | null {
  const space = matchSpace(pathname);
  if (!space) return null;
  if (!session) {
    return `/${space.lang}/connexion?next=${encodeURIComponent(pathname + search)}`;
  }
  const own = `/${space.lang}${NAVIGATION[session.role].base}`;
  if (space.role !== session.role) return own;

  const nav = NAVIGATION[space.role];
  const rest = pathname.slice(own.length).replace(/\/+$/, "");
  const routes = [
    ...nav.items.map((item) => item.href),
    ...(nav.extraRoutes ?? []).map((r) => r.href),
  ];
  const known = routes.some(
    (href) => rest === href || (href !== "" && rest.startsWith(`${href}/`)),
  );
  return known ? null : own;
}
