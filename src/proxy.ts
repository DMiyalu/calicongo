import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { campuses } from "@/content/campuses";
import { programs } from "@/content/programs";
import { routing } from "@/i18n/routing";
import { decodeSession, roles, SESSION_COOKIE } from "@/lib/session";

const intl = createMiddleware(routing);

const locales = routing.locales.join("|");
// Motifs construits depuis des constantes du code (locales, rôles), jamais depuis la requête.
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const protectedPath = new RegExp(`^/(${locales})/(${roles.join("|")})(/|$)`);
// eslint-disable-next-line security/detect-non-literal-regexp -- voir ci-dessus
const slugPath = new RegExp(`^/(${locales})/(campus|programmes)/([^/]+)/?$`);
const knownSlugs = {
  campus: new Set(campuses.map((c) => c.slug)),
  programmes: new Set(programs.map((p) => p.slug)),
};

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const match = pathname.match(protectedPath);

  if (match) {
    const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = `/${match[1]}/connexion`;
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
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
