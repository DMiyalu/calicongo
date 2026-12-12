import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { campuses } from "@/content/campuses";
import { programs } from "@/content/programs";
import { routing } from "@/i18n/routing";
import { roles } from "@/lib/roles";
import { readSession, SESSION_COOKIE } from "@/lib/session";

const intl = createMiddleware(routing);

const locales = routing.locales.join("|");
const protectedPath = new RegExp(`^/(${locales})/(${roles.join("|")})(/|$)`);
/** Inscription à un cours : réservée aux comptes connectés. */
const coursePath = new RegExp(`^/(${locales})/inscription/cours/?$`);
const slugPath = new RegExp(`^/(${locales})/(campus|programmes)/([^/]+)/?$`);
const knownSlugs = {
  campus: new Set(campuses.map((c) => c.slug)),
  programmes: new Set(programs.map((p) => p.slug)),
};

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const space = pathname.match(protectedPath);
  const course = pathname.match(coursePath);

  if (space || course) {
    const session = readSession(request.cookies.get(SESSION_COOKIE)?.value);
    // Pas de session (ou cookie modifié) : connexion pour les espaces, création de compte
    // pour l'inscription à un cours. `next` ramène à la page demandée ensuite.
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = `/${(space ?? course)![1]}/${space ? "connexion" : "inscription"}`;
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
    // Espace d'un autre rôle : retour à son propre espace.
    if (space && space[2] !== session.role) {
      const url = request.nextUrl.clone();
      url.pathname = `/${space[1]}/${session.role}`;
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Slug inconnu : réécriture vers la page 404 AVANT le streaming, pour un vrai statut 404
  // (avec Cache Components, un notFound() dans la page garde le statut 200).
  const slug = pathname.match(slugPath);
  if (slug && !knownSlugs[slug[2] as keyof typeof knownSlugs].has(slug[3])) {
    const url = request.nextUrl.clone();
    url.pathname = `/${slug[1]}/introuvable`;
    return NextResponse.rewrite(url);
  }

  return intl(request);
}

export const config = {
  // Tout sauf les API, les fichiers internes de Next et les fichiers statiques
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
