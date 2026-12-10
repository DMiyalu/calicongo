"use server";

import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { isLocale, routing } from "@/i18n/routing";
import { loginSchema, type LoginValues } from "@/lib/schemas/login";
import { encodeSession, SESSION_COOKIE } from "@/lib/session";

export type SignInResult = { error: "invalid" | "notRegistered" | "code" };

/**
 * Connexion FACTICE : accepte tout identifiant valide et pose un cookie de
 * session. Pour tester l'erreur « non inscrit », utilisez un identifiant
 * contenant « 000000 ». À remplacer par l'API d'authentification (OTP SMS).
 */
export async function signIn(locale: string, input: LoginValues): Promise<SignInResult | void> {
  const parsed = loginSchema.safeParse(input);
  const lang = isLocale(locale) ? locale : routing.defaultLocale;
  if (!parsed.success) return { error: "invalid" };
  const { role, identifier, method, code, remember, next } = parsed.data;

  if (identifier.replace(/\D/g, "").includes("000000")) return { error: "notRegistered" };
  if (method === "otp" && !/^\d{6}$/.test(code)) return { error: "code" };

  (await cookies()).set(SESSION_COOKIE, encodeSession({ role, identifier }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember && { maxAge: 60 * 60 * 24 * 30 }),
  });

  // Retour à la page demandée si elle appartient à l'espace du rôle choisi.
  const safeNext = next.startsWith(`/${lang}/${role}`) ? next.slice(lang.length + 1) : `/${role}`;
  redirect({ href: safeNext, locale: lang });
}

export async function signOut(locale: string) {
  (await cookies()).delete(SESSION_COOKIE);
  redirect({ href: "/connexion", locale: isLocale(locale) ? locale : routing.defaultLocale });
}
