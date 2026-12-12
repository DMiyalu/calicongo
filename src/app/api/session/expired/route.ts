import { NextResponse, type NextRequest } from "next/server";
import { isLocale, routing } from "@/i18n/routing";
import { cookieOptions } from "@/lib/server/signed";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Session fermée par l'API (401 UNAUTHENTICATED sur GET /me) alors que le cookie du site
 * est encore valide : on efface ce cookie puis on renvoie à la connexion. Sans cela,
 * le proxy renverrait /connexion vers l'espace, et l'espace vers /connexion, sans fin.
 * Seule la langue est lue (et validée) : aucune URL de retour n'est acceptée.
 */
export function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang");
  const locale = lang && isLocale(lang) ? lang : routing.defaultLocale;
  const response = NextResponse.redirect(new URL(`/${locale}/connexion`, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  return response;
}
