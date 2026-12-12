"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { isLocale, routing, type Locale } from "@/i18n/routing";
import { roles, type Role } from "@/lib/roles";
import { safeNext } from "@/lib/safe-next";
import {
  identitySchema,
  otpCodeSchema,
  toIdentifier,
  type IdentityValues,
} from "@/lib/schemas/identity";
import { normalizeName, profileSchema, type ProfileValues } from "@/lib/schemas/signup";
import { accountForLogin, createAccount, findAccount } from "@/lib/server/accounts";
import { OTP_TTL_MS, RESEND_DELAY, type Purpose } from "@/lib/server/otp";
import { cookieName, cookieOptions, sign, verify } from "@/lib/server/signed";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

/**
 * Authentification par code à usage unique (SMS ou e-mail), sans mot de passe.
 *
 * MODE MAQUETTE (tant que l'API n'est pas branchée) : seul le FORMAT est
 * vérifié (numéro, e-mail, code à 6 chiffres). Aucun code n'est envoyé et
 * n'importe quel code de 6 chiffres est accepté. Pas de limite de tentatives :
 * l'API fera ses propres contrôles.
 *
 * Mesures conservées : validation serveur de chaque entrée, cookies httpOnly
 * signés, nouvelle session à chaque connexion, redirection limitée à une liste
 * blanche. Les server actions n'acceptent que POST et vérifient Origin = Host (CSRF).
 */

const OTP_COOKIE = cookieName("cali_otp");
const SIGNUP_COOKIE = cookieName("cali_signup");
const SIGNUP_TTL = 15 * 60;

export type AuthError = "invalid" | "phone" | "email" | "code" | "expired";
export interface AuthResult {
  ok?: true;
  error?: AuthError;
  /** Secondes avant de pouvoir redemander un code (après un envoi réussi). */
  resendIn?: number;
}

const purposeSchema = z.enum(["login", "signup"]);
const roleSchema = z.enum(roles);

function langOf(locale: unknown): Locale {
  return typeof locale === "string" && isLocale(locale) ? locale : routing.defaultLocale;
}

async function openSession(
  lang: Locale,
  sub: string,
  role: Role,
  next: unknown,
  remember = true,
): Promise<never> {
  const jar = await cookies();
  jar.set(OTP_COOKIE, "", cookieOptions(0));
  jar.set(SIGNUP_COOKIE, "", cookieOptions(0));
  // Nouveau jeton à chaque connexion : pas de fixation de session.
  jar.set(
    SESSION_COOKIE,
    createSessionToken({ sub, role }, remember),
    sessionCookieOptions(remember),
  );
  return redirect({ href: safeNext(lang, role, next), locale: lang });
}

/**
 * Étape 1 (connexion et création de compte) : demande d'un code pour le
 * téléphone ou l'e-mail. `remember` (connexion) : « Rester connecté sur cet appareil ».
 * Le ticket signé (10 min) garde l'identifiant pour l'étape du code.
 */
export async function requestCode(
  purpose: Purpose,
  identity: IdentityValues,
  role?: Role,
  remember = true,
): Promise<AuthResult> {
  const p = purposeSchema.safeParse(purpose);
  const r = roleSchema.safeParse(role);
  if (!p.success || (p.data === "signup" && !r.success)) return { error: "invalid" };
  const id = identitySchema.safeParse(identity);
  if (!id.success) {
    const field = id.error.issues[0]?.path[0];
    if (field === "national") return { error: "phone" };
    if (field === "email") return { error: "email" };
    return { error: "invalid" };
  }

  // À brancher : demande d'envoi du code à l'API (SMS ou e-mail).
  (await cookies()).set(
    OTP_COOKIE,
    sign(
      {
        sub: toIdentifier(id.data),
        purpose: p.data,
        role: p.data === "signup" ? r.data : undefined,
        remember: remember === true,
      },
      OTP_TTL_MS / 1000,
    ),
    cookieOptions(OTP_TTL_MS / 1000),
  );
  return { ok: true, resendIn: RESEND_DELAY };
}

interface Ticket {
  identifier: string;
  role?: Role | undefined;
  remember: boolean;
}

type Checked = { ticket: Ticket; error?: undefined } | (AuthResult & { ticket?: undefined });

async function checkCode(purpose: Purpose, code: unknown): Promise<Checked> {
  if (!otpCodeSchema.safeParse(code).success) return { error: "code" };

  const body = verify((await cookies()).get(OTP_COOKIE)?.value);
  if (!body || body.purpose !== purpose || typeof body.sub !== "string")
    return { error: "expired" };
  const role = roleSchema.safeParse(body.role);

  // À brancher : vérification du code par l'API. En maquette, tout code de 6 chiffres passe.
  return {
    ticket: {
      identifier: body.sub,
      role: role.success ? role.data : undefined,
      remember: body.remember === true,
    },
  };
}

/** Connexion, étape 2 : vérification du code puis ouverture de la session. */
export async function verifyLoginCode(
  locale: string,
  code: string,
  next: string,
): Promise<AuthResult> {
  const lang = langOf(locale);
  const checked = await checkCode("login", code);
  if (!checked.ticket) return checked;
  const account = accountForLogin(checked.ticket.identifier);
  return openSession(lang, account.identifier, account.role, next, checked.ticket.remember);
}

/**
 * Inscription, étape 1 : vérification du code. Pose un ticket signé (15 min)
 * qui autorise l'étape 2. Si le compte existe déjà, on connecte directement.
 */
export async function verifySignupCode(
  locale: string,
  code: string,
  next: string,
): Promise<AuthResult> {
  const lang = langOf(locale);
  const checked = await checkCode("signup", code);
  if (!checked.ticket) return checked;
  const { identifier, role } = checked.ticket;
  const existing = findAccount(identifier);
  if (existing) return openSession(lang, existing.identifier, existing.role, next);
  if (!role) return { error: "invalid" };

  const jar = await cookies();
  jar.set(OTP_COOKIE, "", cookieOptions(0));
  jar.set(SIGNUP_COOKIE, sign({ sub: identifier, role }, SIGNUP_TTL), cookieOptions(SIGNUP_TTL));
  return { ok: true };
}

/** Inscription, étape 2 : informations personnelles, création du compte, session. */
export async function completeSignup(
  locale: string,
  values: ProfileValues,
  next: string,
): Promise<AuthResult> {
  const lang = langOf(locale);
  const ticket = verify((await cookies()).get(SIGNUP_COOKIE)?.value);
  const role = roleSchema.safeParse(ticket?.role);
  if (!ticket || typeof ticket.sub !== "string" || !role.success) return { error: "expired" };

  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { error: "invalid" };
  const profile: ProfileValues = {
    ...parsed.data,
    firstName: normalizeName(parsed.data.firstName),
    lastName: normalizeName(parsed.data.lastName),
    postName: normalizeName(parsed.data.postName),
  };

  const account = findAccount(ticket.sub) ?? createAccount(ticket.sub, role.data, profile);
  return openSession(lang, account.identifier, account.role, next);
}

export async function signOut(locale: string) {
  (await cookies()).set(SESSION_COOKIE, "", cookieOptions(0));
  redirect({ href: "/connexion", locale: langOf(locale) });
}
