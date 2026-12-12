"use server";

import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { isLocale, routing, type Locale } from "@/i18n/routing";
import { communeGroups, OTHER_CITY } from "@/content/communes";
import { signupRoles, type Role } from "@/lib/roles";
import { safeNext } from "@/lib/safe-next";
import {
  caliIdSchema,
  identitySchema,
  otpCodeSchema,
  toContact,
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
  secondsUntil,
  siteRoleFrom,
  type ApiErrorCode,
  type ApiSession,
  type Contact,
  type StudentUpdate,
} from "@/lib/server/auth-api";
import { CODE_TTL, RESEND_DELAY, type Purpose } from "@/lib/server/otp";
import { cookieName, cookieOptions, sign, verify } from "@/lib/server/signed";
import {
  createSessionToken,
  readSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/session";

/**
 * Connexion et création de compte par code à usage unique (SMS ou e-mail), sans mot de passe.
 * Les appels passent par src/lib/server/auth-api.ts (contrat : docs/api/auth.md) :
 * l'API si `API_URL` est défini, sinon la maquette (format vérifié seulement).
 *
 * Le navigateur ne voit jamais les jetons de l'API : contact ou identifiant en cours,
 * jeton d'inscription et session de l'API vivent dans des cookies httpOnly signés.
 * Validation serveur de chaque entrée, nouvelle session à chaque connexion,
 * redirection limitée à une liste blanche. Les server actions n'acceptent que
 * POST et vérifient Origin = Host (CSRF).
 */

const OTP_COOKIE = cookieName("cali_otp");
const SIGNUP_COOKIE = cookieName("cali_signup");
/** Durée de validité du jeton d'inscription (15 min, usage unique). */
const SIGNUP_TTL = 900;

export type AuthError =
  | "invalid"
  | "phone"
  | "email"
  | "caliId"
  | "code"
  | "expired"
  | "linkExpired"
  | "tooMany"
  | "forbidden"
  | "contactTaken"
  | "noSpace"
  | "unavailable";

export interface AuthResult {
  ok?: true;
  error?: AuthError;
  /** Secondes avant de pouvoir redemander un code (après un envoi réussi). */
  resendIn?: number;
  /** Secondes à attendre (erreur `tooMany`). */
  retryAfter?: number;
  /** Création de compte : le contact a déjà un compte, voici son identifiant CALI. */
  existing?: string;
  /** Création de compte terminée : identifiant CALI du nouveau compte. */
  identifier?: string;
  /** Création de compte terminée : espace à ouvrir (chemin sans préfixe de langue). */
  href?: string;
}

/** Erreur de l'API → message affiché. Décide sur le champ `code`, jamais sur le texte. */
function fromApi(error: unknown, channel?: "sms" | "email"): AuthResult {
  const api = error instanceof ApiError ? error : null;
  const code: ApiErrorCode = api?.code ?? "unavailable";
  const map: Record<ApiErrorCode, AuthError> = {
    VALIDATION_FAILED: channel === "email" ? "email" : channel === "sms" ? "phone" : "invalid",
    OTP_INVALID: "code",
    OTP_EXPIRED: "expired",
    TOKEN_INVALID: "expired",
    CREDENTIALS_INVALID: "invalid",
    TOTP_REQUIRED: "noSpace",
    UNAUTHENTICATED: "expired",
    FORBIDDEN: "forbidden",
    CONTACT_TAKEN: "contactTaken",
    RATE_LIMITED: "tooMany",
    NOT_FOUND: "invalid",
    unavailable: "unavailable",
  };
  const result: AuthResult = { error: map[code] };
  if (code === "RATE_LIMITED") result.retryAfter = api?.retryAfter ?? RESEND_DELAY;
  return result;
}

function langOf(locale: unknown): Locale {
  return typeof locale === "string" && isLocale(locale) ? locale : routing.defaultLocale;
}

function contactError(identity: unknown): AuthResult | null {
  const id = identitySchema.safeParse(identity);
  if (id.success) return null;
  const field = id.error.issues[0]?.path[0];
  if (field === "national") return { error: "phone" };
  if (field === "email") return { error: "email" };
  return { error: "invalid" };
}

/** Ouvre la session du site (nouveau jeton à chaque connexion : pas de fixation de session). */
async function openSession(
  account: { sub: string; role: Role },
  api: ApiSession,
  remember: boolean,
) {
  const jar = await cookies();
  jar.set(OTP_COOKIE, "", cookieOptions(0));
  jar.set(SIGNUP_COOKIE, "", cookieOptions(0));
  const expiresIn = secondsUntil(api.expiresAt);
  jar.set(
    SESSION_COOKIE,
    createSessionToken({ ...account, token: api.session }, remember, expiresIn),
    sessionCookieOptions(remember, expiresIn),
  );
}

/** Contact ou identifiant gardé entre l'envoi du code et sa vérification. */
async function keepTicket(ticket: Record<string, unknown>) {
  (await cookies()).set(OTP_COOKIE, sign(ticket, CODE_TTL), cookieOptions(CODE_TTL));
}

async function readTicket(purpose: Purpose) {
  const ticket = verify((await cookies()).get(OTP_COOKIE)?.value);
  return ticket?.purpose === purpose ? ticket : null;
}

/* ------------------------------------------------------------------ */
/* Création de compte                                                  */
/* ------------------------------------------------------------------ */

/** Inscription, étape 1 : POST /auth/signup/code avec le téléphone ou l'e-mail. */
export async function requestSignupCode(identity: IdentityValues, role: Role): Promise<AuthResult> {
  // Formateur et entreprise ne peuvent pas encore créer leur compte (jamais envoyés comme apprenant).
  if (!signupRoles.includes(role)) return { error: "invalid" };
  const invalid = contactError(identity);
  if (invalid) return invalid;

  const contact = toContact(identity);
  try {
    await authApi().signupCode(contact);
    await keepTicket({ purpose: "signup", contact });
    return { ok: true, resendIn: RESEND_DELAY };
  } catch (error) {
    return fromApi(error, identity.channel);
  }
}

function contactOf(value: unknown): Contact | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.phone === "string") return { phone: v.phone };
  if (typeof v.email === "string") return { email: v.email };
  return null;
}

/**
 * Inscription, vérification du code : POST /auth/signup/verify.
 * - contact nouveau : garde le jeton d'inscription (cookie signé) pour l'étape 2 ;
 * - contact déjà inscrit : renvoie son identifiant CALI, sans ouvrir de session.
 */
export async function verifySignupCode(code: string): Promise<AuthResult> {
  if (!otpCodeSchema.safeParse(code).success) return { error: "code" };
  const contact = contactOf((await readTicket("signup"))?.contact);
  if (!contact) return { error: "expired" };

  try {
    const result = await authApi().signupVerify(contact, code);
    const jar = await cookies();
    jar.set(OTP_COOKIE, "", cookieOptions(0));
    if (result.status === "existing") return { ok: true, existing: result.identifier };
    jar.set(SIGNUP_COOKIE, sign({ st: result.signupToken }, SIGNUP_TTL), cookieOptions(SIGNUP_TTL));
    return { ok: true };
  } catch (error) {
    return fromApi(error);
  }
}

/** Fiche de l'apprenant à compléter : seulement les champs renseignés (jamais null ni ""). */
function studentFields(v: ProfileValues): StudentUpdate {
  const fields: StudentUpdate = { birthDate: toBirthDate(v.birthDay, v.birthMonth, v.birthYear) };
  const postName = normalizeName(v.postName);
  if (postName) fields.postName = postName;
  if (v.commune !== OTHER_CITY) {
    const group = communeGroups.find((g) => (g.communes as readonly string[]).includes(v.commune));
    if (group) {
      fields.city = group.id === "kinshasa" ? "Kinshasa" : "Lubumbashi";
      fields.commune = v.commune;
    }
  }
  return fields;
}

/**
 * Inscription, étape 2 : POST /auth/signup/complete (prénom et nom), puis fiche de
 * l'apprenant (PATCH /me/students/{id}). Ouvre la session mais ne redirige pas :
 * l'écran suivant affiche l'identifiant CALI, demandé à chaque connexion.
 */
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

  const api = authApi();
  let session: ApiSession;
  try {
    session = await api.signupComplete({
      signupToken: ticket.st,
      firstName: normalizeName(v.firstName),
      lastName: normalizeName(v.lastName),
    });
  } catch (error) {
    return fromApi(error);
  }

  // Le compte existe : un échec ici n'empêche pas d'entrer, la fiche se complétera plus tard.
  const me = await api.me(session.session).catch(() => null);
  if (me?.student) {
    await api.updateStudent(session.session, me.student.id, studentFields(v)).catch(() => null);
  }

  const role = (me && siteRoleFrom(me)) ?? "apprenant";
  await openSession({ sub: me?.id ?? session.identifier, role }, session, true);
  return { ok: true, identifier: session.identifier, href: safeNext(langOf(locale), role, next) };
}

/* ------------------------------------------------------------------ */
/* Connexion                                                           */
/* ------------------------------------------------------------------ */

/**
 * Connexion, étape 1 : POST /auth/login/code avec l'identifiant CALI.
 * L'API répond de la même façon que le compte existe ou non : l'écran reste neutre.
 * `remember` : « Rester connecté sur cet appareil » (cookie du site seulement).
 */
export async function requestLoginCode(identifier: string, remember = true): Promise<AuthResult> {
  const id = caliIdSchema.safeParse(identifier);
  if (!id.success) return { error: "caliId" };
  try {
    await authApi().loginCode(id.data);
    await keepTicket({ purpose: "login", id: id.data, remember: remember === true });
    return { ok: true, resendIn: RESEND_DELAY };
  } catch (error) {
    return fromApi(error);
  }
}

/**
 * Connexion, étape 2 : POST /auth/login/code/verify, puis GET /me pour connaître
 * l'espace. Le personnel et les comptes parents n'ont pas (encore) d'espace sur le site :
 * leur session de l'API est refermée aussitôt.
 */
export async function verifyLoginCode(
  locale: string,
  code: string,
  next: string,
): Promise<AuthResult> {
  if (!otpCodeSchema.safeParse(code).success) return { error: "code" };
  const ticket = await readTicket("login");
  if (typeof ticket?.id !== "string") return { error: "expired" };

  const api = authApi();
  let session: ApiSession;
  let role: Role | null;
  let sub: string;
  try {
    session = await api.loginVerify(ticket.id, code);
  } catch (error) {
    return fromApi(error);
  }
  try {
    const me = await api.me(session.session);
    role = siteRoleFrom(me);
    sub = me.id;
  } catch (error) {
    await api.logout(session.session).catch(() => undefined);
    return fromApi(error);
  }
  if (!role) {
    await api.logout(session.session).catch(() => undefined);
    (await cookies()).set(OTP_COOKIE, "", cookieOptions(0));
    return { error: "noSpace" };
  }

  const lang = langOf(locale);
  await openSession({ sub, role }, session, ticket.remember === true);
  return redirect({ href: safeNext(lang, role, next), locale: lang });
}

/** Identifiant oublié : POST /auth/identifier/recover. Réponse neutre, que le contact existe ou non. */
export async function recoverIdentifier(identity: IdentityValues): Promise<AuthResult> {
  const invalid = contactError(identity);
  if (invalid) return invalid;
  try {
    await authApi().recoverIdentifier(toContact(identity));
    return { ok: true };
  } catch (error) {
    return fromApi(error, identity.channel);
  }
}

/** Lien de confirmation d'e-mail (jeton lu dans le fragment de l'URL) : POST /auth/email/verify. */
export async function confirmEmail(token: string): Promise<AuthResult> {
  if (typeof token !== "string" || !/^\S{1,1024}$/.test(token)) return { error: "linkExpired" };
  try {
    await authApi().verifyEmail(token);
    return { ok: true };
  } catch (error) {
    const result = fromApi(error);
    return result.error === "expired" || result.error === "invalid"
      ? { error: "linkExpired" }
      : result;
  }
}

/** Déconnexion : POST /auth/logout (au mieux), puis suppression du cookie du site. */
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
