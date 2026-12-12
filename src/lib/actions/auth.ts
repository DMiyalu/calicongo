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
import {
  normalizeName,
  profileSchema,
  toBirthDate,
  type ProfileValues,
} from "@/lib/schemas/signup";
import {
  ApiError,
  authApi,
  type ApiErrorCode,
  type AuthenticatedResult,
} from "@/lib/server/auth-api";
import { RESEND_DELAY, type Purpose } from "@/lib/server/otp";
import { cookieName, cookieOptions, sign, verify } from "@/lib/server/signed";
import {
  createSessionToken,
  readSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/session";

/**
 * Authentification par code à usage unique (SMS ou e-mail), sans mot de passe.
 * Les appels passent par src/lib/server/auth-api.ts (contrat : docs/api/auth.md) :
 * l'API si `API_URL` est défini, sinon la maquette (format vérifié seulement).
 *
 * Le navigateur ne voit jamais les jetons de l'API : requestId, jeton
 * d'inscription et jeton d'accès vivent dans des cookies httpOnly signés.
 * Validation serveur de chaque entrée, nouvelle session à chaque connexion,
 * redirection limitée à une liste blanche. Les server actions n'acceptent que
 * POST et vérifient Origin = Host (CSRF).
 */

const OTP_COOKIE = cookieName("cali_otp");
const SIGNUP_COOKIE = cookieName("cali_signup");

export type AuthError =
  "invalid" | "phone" | "email" | "noAccount" | "code" | "expired" | "unavailable";
export interface AuthResult {
  ok?: true;
  error?: AuthError;
  /** Secondes avant de pouvoir redemander un code (après un envoi réussi). */
  resendIn?: number;
}

/** Erreur de l'API → message affiché. */
function fromApi(error: unknown, channel?: "sms" | "email"): AuthResult {
  const code: ApiErrorCode = error instanceof ApiError ? error.code : "unavailable";
  const map: Record<ApiErrorCode, AuthError> = {
    validation_error: "invalid",
    invalid_destination: channel === "email" ? "email" : "phone",
    account_not_found: "noAccount",
    invalid_code: "code",
    code_expired: "expired",
    signup_token_invalid: "expired",
    unauthorized: "expired",
    unavailable: "unavailable",
  };
  return { error: map[code] };
}

const purposeSchema = z.enum(["login", "signup"]);
const roleSchema = z.enum(roles);

function langOf(locale: unknown): Locale {
  return typeof locale === "string" && isLocale(locale) ? locale : routing.defaultLocale;
}

async function openSession(
  lang: Locale,
  auth: AuthenticatedResult,
  next: unknown,
  remember: boolean,
): Promise<never> {
  const jar = await cookies();
  jar.set(OTP_COOKIE, "", cookieOptions(0));
  jar.set(SIGNUP_COOKIE, "", cookieOptions(0));
  const { user, accessToken, expiresIn } = auth;
  // Nouveau jeton à chaque connexion : pas de fixation de session.
  jar.set(
    SESSION_COOKIE,
    createSessionToken({ sub: user.id, role: user.role, token: accessToken }, remember, expiresIn),
    sessionCookieOptions(remember, expiresIn),
  );
  return redirect({ href: safeNext(lang, user.role, next), locale: lang });
}

/**
 * Étape 1 (connexion et création de compte) : POST /auth/otp/send.
 * `remember` (connexion) : « Rester connecté sur cet appareil ».
 */
export async function requestCode(
  purpose: Purpose,
  identity: IdentityValues,
  role?: Role,
  remember = true,
  locale?: string,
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

  const { channel } = id.data;
  try {
    const sent = await authApi().sendCode(
      {
        purpose: p.data,
        channel,
        destination: toIdentifier(id.data),
        role: p.data === "signup" ? r.data : undefined,
      },
      langOf(locale),
    );
    (await cookies()).set(
      OTP_COOKIE,
      sign({ rid: sent.requestId, purpose: p.data, remember: remember === true }, sent.expiresIn),
      cookieOptions(sent.expiresIn),
    );
    return { ok: true, resendIn: sent.resendIn || RESEND_DELAY };
  } catch (error) {
    return fromApi(error, channel);
  }
}

/** Étape 2 : POST /auth/otp/verify avec le requestId gardé dans le cookie. */
async function checkCode(purpose: Purpose, code: unknown) {
  if (!otpCodeSchema.safeParse(code).success) return { error: "code" as const };
  const ticket = verify((await cookies()).get(OTP_COOKIE)?.value);
  if (!ticket || ticket.purpose !== purpose || typeof ticket.rid !== "string") {
    return { error: "expired" as const };
  }
  const remember = ticket.remember === true;
  try {
    return { result: await authApi().verifyCode(ticket.rid, code as string, remember), remember };
  } catch (error) {
    return fromApi(error);
  }
}

/** Connexion, étape 2 : vérification du code puis ouverture de la session. */
export async function verifyLoginCode(
  locale: string,
  code: string,
  next: string,
): Promise<AuthResult> {
  const checked = await checkCode("login", code);
  if (!("result" in checked)) return checked;
  // Une connexion ne peut pas aboutir à une création de compte.
  if (checked.result.status !== "authenticated") return { error: "noAccount" };
  return openSession(langOf(locale), checked.result, next, checked.remember);
}

/**
 * Inscription, étape 1 : vérification du code. Garde le jeton d'inscription
 * (cookie signé) pour l'étape 2. Si le compte existe déjà, on connecte directement.
 */
export async function verifySignupCode(
  locale: string,
  code: string,
  next: string,
): Promise<AuthResult> {
  const checked = await checkCode("signup", code);
  if (!("result" in checked)) return checked;
  const { result } = checked;
  if (result.status === "authenticated") return openSession(langOf(locale), result, next, true);

  const jar = await cookies();
  jar.set(OTP_COOKIE, "", cookieOptions(0));
  jar.set(
    SIGNUP_COOKIE,
    sign({ st: result.signupToken }, result.expiresIn),
    cookieOptions(result.expiresIn),
  );
  return { ok: true };
}

/** Inscription, étape 2 : POST /auth/register, puis session. */
export async function completeSignup(
  locale: string,
  values: ProfileValues,
  next: string,
): Promise<AuthResult> {
  const ticket = verify((await cookies()).get(SIGNUP_COOKIE)?.value);
  if (typeof ticket?.st !== "string") return { error: "expired" };

  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { error: "invalid" };
  const v = parsed.data;
  const postName = normalizeName(v.postName);

  let auth: AuthenticatedResult;
  try {
    auth = await authApi().register(ticket.st, {
      firstName: normalizeName(v.firstName),
      lastName: normalizeName(v.lastName),
      postName: postName || null,
      birthDate: toBirthDate(v.birthDay, v.birthMonth, v.birthYear),
      commune: v.commune,
    });
  } catch (error) {
    return fromApi(error);
  }
  return openSession(langOf(locale), auth, next, true);
}

/** Déconnexion : POST /auth/logout (au mieux), puis suppression du cookie. */
export async function signOut(locale: string) {
  const jar = await cookies();
  const token = readSession(jar.get(SESSION_COOKIE)?.value)?.token;
  if (token)
    await authApi()
      .logout(token)
      .catch(() => undefined);
  jar.set(SESSION_COOKIE, "", cookieOptions(0));
  redirect({ href: "/connexion", locale: langOf(locale) });
}
