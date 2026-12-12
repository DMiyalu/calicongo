"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { isLocale, routing, type Locale } from "@/i18n/routing";
import { roles, type Role } from "@/lib/roles";
import {
  identitySchema,
  otpCodeSchema,
  toIdentifier,
  type IdentityValues,
} from "@/lib/schemas/identity";
import { normalizeName, profileSchema, type ProfileValues } from "@/lib/schemas/signup";
import { accountForLogin, createAccount, findAccount } from "@/lib/server/accounts";
import {
  checkChallenge,
  createChallenge,
  deliverCode,
  OTP_TTL_MS,
  type Challenge,
  type Purpose,
} from "@/lib/server/otp";
import { hitAll } from "@/lib/server/rate-limit";
import { cookieName, cookieOptions, sign, verify } from "@/lib/server/signed";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

/**
 * Authentification par code à usage unique (SMS ou e-mail), sans mot de passe.
 * Mesures (OWASP ASVS V2, V3, V5) : validation serveur de chaque entrée,
 * codes hachés à usage unique et à durée courte, limitation de débit,
 * réponses identiques que le compte existe ou non, cookies httpOnly signés,
 * nouvelle session à chaque connexion, redirection limitée à une liste blanche.
 * Les server actions n'acceptent que POST et vérifient Origin = Host (CSRF).
 */

const OTP_COOKIE = cookieName("cali_otp");
const SIGNUP_COOKIE = cookieName("cali_signup");
const SIGNUP_TTL = 15 * 60;

export type AuthError = "invalid" | "rateLimited" | "code" | "expired";
export interface AuthResult {
  ok?: true;
  error?: AuthError;
  retryAfter?: number;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const purposeSchema = z.enum(["login", "signup"]);
const roleSchema = z.enum(roles);
const nextSchema = z.string().max(512);

function langOf(locale: unknown): Locale {
  return typeof locale === "string" && isLocale(locale) ? locale : routing.defaultLocale;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  // Derrière un proxy de confiance uniquement (hébergeur) : sinon l'en-tête est falsifiable.
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Page de retour : seulement l'espace du rôle ou l'inscription au cours, jamais une URL externe. */
function safeNext(lang: Locale, role: Role, next: unknown): string {
  const parsed = nextSchema.safeParse(next);
  const fallback = `/${role}`;
  if (!parsed.success) return fallback;
  const value = parsed.data;
  if (!value.startsWith(`/${lang}/`) || value.includes("//") || value.includes("\\")) {
    return fallback;
  }
  const path = value.slice(lang.length + 1);
  const allowed = [`/${role}`, "/inscription/cours"].some(
    (base) => path === base || path.startsWith(`${base}/`) || path.startsWith(`${base}?`),
  );
  return allowed ? path : fallback;
}

async function openSession(lang: Locale, sub: string, role: Role, next: unknown): Promise<never> {
  const jar = await cookies();
  jar.set(OTP_COOKIE, "", cookieOptions(0));
  jar.set(SIGNUP_COOKIE, "", cookieOptions(0));
  // Nouveau jeton à chaque connexion : pas de fixation de session.
  jar.set(SESSION_COOKIE, createSessionToken({ sub, role }), sessionCookieOptions);
  return redirect({ href: safeNext(lang, role, next), locale: lang });
}

/** Étape 1 (connexion et inscription) : envoi d'un code au téléphone ou à l'e-mail. */
export async function requestCode(
  purpose: Purpose,
  identity: IdentityValues,
  role?: Role,
): Promise<AuthResult> {
  const p = purposeSchema.safeParse(purpose);
  const id = identitySchema.safeParse(identity);
  const r = roleSchema.safeParse(role);
  if (!p.success || !id.success || (p.data === "signup" && !r.success)) return { error: "invalid" };

  const identifier = toIdentifier(id.data);
  const ip = await clientIp();
  const limit = hitAll([
    [`send:${identifier}`, { max: 1, windowMs: MINUTE }],
    [`send-hour:${identifier}`, { max: 5, windowMs: HOUR }],
    [`send-ip:${ip}`, { max: 20, windowMs: HOUR }],
  ]);
  if (!limit.ok) return { error: "rateLimited", retryAfter: limit.retryAfter };

  const { id: challengeId, code } = createChallenge({
    purpose: p.data,
    channel: id.data.channel,
    identifier,
    role: p.data === "signup" ? r.data : undefined,
  });
  (await cookies()).set(
    OTP_COOKIE,
    sign({ cid: challengeId }, OTP_TTL_MS / 1000),
    cookieOptions(OTP_TTL_MS / 1000),
  );

  // Connexion : même réponse que le compte existe ou non (pas d'énumération des comptes).
  if (p.data === "signup" || accountForLogin(identifier)) {
    await deliverCode(id.data.channel, identifier, code);
  }
  return { ok: true };
}

type Checked =
  { challenge: Challenge; error?: undefined } | (AuthResult & { challenge?: undefined });

async function checkCode(purpose: Purpose, code: unknown): Promise<Checked> {
  const parsed = otpCodeSchema.safeParse(code);
  if (!parsed.success) return { error: "code" as const };

  const limit = hitAll([[`verify-ip:${await clientIp()}`, { max: 30, windowMs: 10 * MINUTE }]]);
  if (!limit.ok) return { error: "rateLimited" as const, retryAfter: limit.retryAfter };

  const jar = await cookies();
  const cid = verify(jar.get(OTP_COOKIE)?.value)?.cid;
  if (typeof cid !== "string") return { error: "expired" as const };

  const result = checkChallenge(cid, purpose, parsed.data);
  if (!result.ok) {
    if (result.reason === "expired") jar.set(OTP_COOKIE, "", cookieOptions(0));
    return { error: result.reason };
  }
  return { challenge: result.challenge };
}

/** Connexion, étape 2 : vérification du code puis ouverture de la session. */
export async function verifyLoginCode(
  locale: string,
  code: string,
  next: string,
): Promise<AuthResult> {
  const lang = langOf(locale);
  const checked = await checkCode("login", code);
  if (!checked.challenge) return checked;
  const account = accountForLogin(checked.challenge.identifier);
  if (!account) return { error: "code" };
  return openSession(lang, account.identifier, account.role, next);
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
  if (!checked.challenge) return checked;
  const { identifier, role } = checked.challenge;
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
