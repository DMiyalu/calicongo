import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { campuses } from "@/content/campuses";
import { programs } from "@/content/programs";
import { routing } from "@/i18n/routing";
import { readSession, SESSION_COOKIE } from "@/lib/session";
import { matchSpace, spaceRedirect } from "@/lib/space-guard";

const intl = createMiddleware(routing);

const locales = routing.locales.join("|");
// Motifs construits depuis des constantes du code (locales), jamais depuis la requête.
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

  // Espaces connectés : garde commune (src/lib/space-guard.ts).
  if (matchSpace(pathname)) {
    const target = spaceRedirect(
      pathname,
      readSession(request.cookies.get(SESSION_COOKIE)?.value),
      search,
    );
    if (target) {
      const [path = "", query = ""] = target.split("?");
      const url = request.nextUrl.clone();
      url.pathname = path;
      url.search = query ? `?${query}` : "";
      return NextResponse.redirect(url);
    }
  }

  // Inscription à un cours : réservée aux comptes connectés (`next` ramène au cours).
  const course = pathname.match(coursePath);
  if (course && !readSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${course[1] ?? routing.defaultLocale}/creer-un-compte`;
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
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
