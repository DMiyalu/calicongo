import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { campuses } from "@/content/campuses";
import { programs } from "@/content/programs";
import { routing } from "@/i18n/routing";
import { roles } from "@/lib/roles";
import { readSession, SESSION_COOKIE } from "@/lib/session";

const intl = createMiddleware(routing);

const locales = routing.locales.join("|");
// Motifs construits depuis des constantes du code (locales, rôles), jamais depuis la requête.
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const protectedPath = new RegExp(`^/(${locales})/(${roles.join("|")})(/|$)`);
/** Inscription à un cours : réservée aux comptes connectés. */
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const coursePath = new RegExp(`^/(${locales})/inscription/cours/?$`);
/** Connexion et création de compte : un compte déjà connecté va directement à son espace. */
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const authPath = new RegExp(`^/(${locales})/(connexion|creer-un-compte)/?$`);
/** Ancienne URL de création de compte (avant le module 01). */
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const legacySignupPath = new RegExp(`^/(${locales})/inscription/?$`);
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const slugPath = new RegExp(`^/(${locales})/(campus|programmes)/([^/]+)/?$`);
const knownSlugs = {
  campus: new Set(campuses.map((c) => c.slug)),
  programmes: new Set(programs.map((p) => p.slug)),
};

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const legacy = pathname.match(legacySignupPath);
  if (legacy) {
    const url = request.nextUrl.clone();
    url.pathname = `/${legacy[1]}/creer-un-compte`;
    return NextResponse.redirect(url, 308);
  }

  const auth = pathname.match(authPath);
  if (auth) {
    const session = readSession(request.cookies.get(SESSION_COOKIE)?.value);
    if (session) {
      const url = request.nextUrl.clone();
      url.pathname = `/${auth[1]}/${session.role}`;
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const space = pathname.match(protectedPath);
  const course = pathname.match(coursePath);

  if (space || course) {
    const session = readSession(request.cookies.get(SESSION_COOKIE)?.value);
    // Pas de session (ou cookie modifié) : connexion pour les espaces, création de compte
    // pour l'inscription à un cours. `next` ramène à la page demandée ensuite.
    if (!session) {
      const url = request.nextUrl.clone();
      const lang = (space ?? course)?.[1] ?? routing.defaultLocale;
      url.pathname = `/${lang}/${space ? "connexion" : "creer-un-compte"}`;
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
  const [, slugLocale = "", slugKind = "", slugValue = ""] = slug ?? [];
  if (slug && !knownSlugs[slugKind as keyof typeof knownSlugs].has(slugValue)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${slugLocale}/introuvable`;
    return NextResponse.rewrite(url);
  }

  return intl(request);
}

export const config = {
  // Tout sauf les API, les fichiers internes de Next et les fichiers statiques
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
