import { apiBaseUrl } from "@/env.server";
import type { Role } from "@/lib/roles";
import {
  createAccount,
  findAccount,
  findAccountByContact,
  saveAccount,
  type MockAccount,
} from "./accounts";

/**
 * Client de l'API d'authentification CALI. Contrat : docs/api/auth.md.
 *
 * - `API_URL` défini → appels HTTP à l'API (httpAuthApi), ex. `http://localhost:4000/api/v1`.
 * - `API_URL` absent → maquette en mémoire (mockAuthApi) : seul le format est
 *   vérifié, tout code de 6 chiffres passe, un identifiant inconnu entre comme apprenant.
 *
 * Appelé par le serveur Next.js uniquement. La session de l'API est la paire
 * `cali_session=…` de son `Set-Cookie` : elle est renvoyée telle quelle dans
 * l'en-tête `Cookie` et ne va jamais au navigateur.
 */

/** Contact vérifié : `+243812345678` (E.164) ou e-mail en minuscules. */
export type Contact = { phone: string } | { email: string };

export type SignupVerifyResult =
  { status: "verified"; signupToken: string } | { status: "existing"; identifier: string };

export interface SignupCompleteInput {
  signupToken: string;
  firstName: string;
  lastName: string;
}

/** Session ouverte par l'API. */
export interface ApiSession {
  identifier: string;
  /** Date ISO de fin de session. */
  expiresAt: string;
  /** Paire `cali_session=…` (ou `__Host-cali_session=…`) à renvoyer dans l'en-tête Cookie. */
  session: string;
}

export interface Student {
  id: string;
  studentNo: string;
  firstName: string;
  lastName: string;
  postName: string | null;
  /** AAAA-MM-JJ */
  birthDate: string | null;
  sex: string | null;
  profession: string | null;
  city: string | null;
  commune: string | null;
}

/** Champs modifiables de la fiche : une clé absente n'est pas modifiée (jamais null ni ""). */
export type StudentUpdate = Partial<
  Pick<Student, "postName" | "birthDate" | "city" | "commune"> & { profession: string }
>;

export type ApiRole =
  | "STUDENT"
  | "TEACHER"
  | "EVALUATOR"
  | "ENROLLMENT"
  | "FINANCE"
  | "COMPANY"
  | "MANAGEMENT"
  | "ADMIN";

export interface Me {
  id: string;
  identifier: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  hasPassword: boolean;
  createdAt: string;
  roles: { role: ApiRole; campusId: string | null }[];
  /** null pour un compte parent. */
  student: Student | null;
}

/** Codes d'erreur de l'API (champ `code` des réponses application/problem+json). */
const apiCodes = [
  "VALIDATION_FAILED",
  "OTP_INVALID",
  "OTP_EXPIRED",
  "TOKEN_INVALID",
  "CREDENTIALS_INVALID",
  "TOTP_REQUIRED",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "CONTACT_TAKEN",
  "RATE_LIMITED",
  "NOT_FOUND",
] as const;

export type ApiErrorCode =
  | (typeof apiCodes)[number]
  /** Réseau, délai dépassé, 5xx, code inconnu ou réponse illisible. */
  | "unavailable";

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status: number,
    /** Secondes à attendre (RATE_LIMITED). */
    readonly retryAfter?: number,
  ) {
    super(`API ${status} ${code}`);
    this.name = "ApiError";
  }
}

export interface AuthApi {
  signupCode(contact: Contact): Promise<void>;
  signupVerify(contact: Contact, code: string): Promise<SignupVerifyResult>;
  signupComplete(input: SignupCompleteInput): Promise<ApiSession>;
  loginCode(identifier: string): Promise<void>;
  loginVerify(identifier: string, code: string): Promise<ApiSession>;
  logout(session: string): Promise<void>;
  recoverIdentifier(contact: Contact): Promise<void>;
  verifyEmail(token: string): Promise<void>;
  me(session: string): Promise<Me>;
  updateStudent(session: string, id: string, fields: StudentUpdate): Promise<Student>;
}

/** Espace du site d'après les rôles de l'API, ou null si le site n'en a pas (personnel, parent). */
export function siteRoleFrom(me: Me): Role | null {
  const has = (role: ApiRole) => me.roles.some((r) => r.role === role);
  if (has("STUDENT") && me.student) return "apprenant";
  if (has("TEACHER")) return "formateur";
  if (has("COMPANY")) return "entreprise";
  return null;
}

/** Secondes restantes jusqu'à `expiresAt` (au moins 1). */
export function secondsUntil(expiresAt: string, now = Date.now()): number {
  const end = Date.parse(expiresAt);
  return Number.isFinite(end) ? Math.max(1, Math.floor((end - now) / 1000)) : 1;
}

/** « cali_session=… » à garder côté serveur et à renvoyer dans l'en-tête Cookie. */
export function apiSessionFrom(res: Response): string | null {
  for (const header of res.headers.getSetCookie()) {
    const pair = header.split(";")[0] ?? "";
    if (/^(?:__Host-)?cali_session=.+/.test(pair)) return pair;
  }
  return null;
}

const TIMEOUT_MS = 10_000;
const knownCodes = new Set<string>(apiCodes);

type Method = "GET" | "POST" | "PATCH";

/** Client HTTP : `baseUrl` = valeur de `API_URL`, ex. `http://localhost:4000/api/v1`. */
export function httpAuthApi(baseUrl: string, fetcher: typeof fetch = fetch): AuthApi {
  const root = baseUrl.replace(/\/+$/, "");

  async function call(
    method: Method,
    path: string,
    options: { body?: object; session?: string } = {},
  ): Promise<Response> {
    let res: Response;
    try {
      res = await fetcher(`${root}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...(options.session ? { Cookie: options.session } : {}),
        },
        body: options.body ? JSON.stringify(options.body) : null,
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ApiError("unavailable", 0);
    }
    if (res.ok) return res;

    const data = (await res.json().catch(() => null)) as {
      code?: unknown;
      retryAfter?: unknown;
    } | null;
    const code = data?.code;
    if (res.status < 500 && typeof code === "string" && knownCodes.has(code)) {
      const header = Number(res.headers.get("retry-after"));
      const retryAfter =
        typeof data?.retryAfter === "number"
          ? data.retryAfter
          : Number.isFinite(header) && header > 0
            ? header
            : undefined;
      throw new ApiError(code as ApiErrorCode, res.status, retryAfter);
    }
    throw new ApiError("unavailable", res.status);
  }

  async function json<T>(res: Response): Promise<T> {
    const data: unknown = await res.json().catch(() => null);
    if (data === null || typeof data !== "object") throw new ApiError("unavailable", res.status);
    return data as T;
  }

  /** Réponse de connexion : corps + paire de session du Set-Cookie. */
  async function session(res: Response): Promise<ApiSession> {
    const body = await json<{ identifier: string; expiresAt: string }>(res);
    const pair = apiSessionFrom(res);
    if (!pair) throw new ApiError("unavailable", res.status);
    return { identifier: body.identifier, expiresAt: body.expiresAt, session: pair };
  }

  const none = (): void => undefined;

  return {
    signupCode: (contact) => call("POST", "/auth/signup/code", { body: contact }).then(none),
    signupVerify: async (contact, code) =>
      json<SignupVerifyResult>(
        await call("POST", "/auth/signup/verify", { body: { ...contact, code } }),
      ),
    signupComplete: async ({ signupToken, firstName, lastName }) =>
      session(
        await call("POST", "/auth/signup/complete", {
          body: { signupToken, firstName, lastName },
        }),
      ),
    loginCode: (identifier) =>
      call("POST", "/auth/login/code", { body: { identifier } }).then(none),
    loginVerify: async (identifier, code) =>
      session(await call("POST", "/auth/login/code/verify", { body: { identifier, code } })),
    logout: (pair) => call("POST", "/auth/logout", { session: pair }).then(none),
    recoverIdentifier: (contact) =>
      call("POST", "/auth/identifier/recover", { body: contact }).then(none),
    verifyEmail: (token) => call("POST", "/auth/email/verify", { body: { token } }).then(none),
    me: async (pair) => json<Me>(await call("GET", "/me", { session: pair })),
    updateStudent: async (pair, id, fields) =>
      json<Student>(
        await call("PATCH", `/me/students/${encodeURIComponent(id)}`, {
          body: fields,
          session: pair,
        }),
      ),
  };
}

/* ------------------------------------------------------------------ */
/* Maquette (sans API) : comptes en mémoire (src/lib/server/accounts.ts). */
/* ------------------------------------------------------------------ */

const MOCK_SESSION_TTL = 60 * 60 * 24 * 30;
const MOCK_PREFIX = "cali_session=mock.";

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
function decode(value: string): Record<string, unknown> | null {
  try {
    return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const contactOf = (contact: Contact) => ("phone" in contact ? contact.phone : contact.email);

function mockSession(account: MockAccount): ApiSession {
  return {
    identifier: account.identifier,
    expiresAt: new Date(Date.now() + MOCK_SESSION_TTL * 1000).toISOString(),
    session: `${MOCK_PREFIX}${encode({ id: account.identifier })}`,
  };
}

function mockAccountOf(pair: string): MockAccount {
  const data = pair.startsWith(MOCK_PREFIX) ? decode(pair.slice(MOCK_PREFIX.length)) : null;
  const account = typeof data?.id === "string" ? findAccount(data.id) : undefined;
  if (!account) throw new ApiError("UNAUTHENTICATED", 401);
  return account;
}

/** Une exception devient une promesse rejetée, comme avec fetch. */
const later = <R>(fn: () => R): Promise<R> => Promise.resolve().then(fn);

export const mockAuthApi: AuthApi = {
  // Aucun code n'est envoyé : tout code de 6 chiffres est accepté.
  signupCode: () => later(() => undefined),
  signupVerify: (contact) =>
    later((): SignupVerifyResult => {
      const existing = findAccountByContact(contactOf(contact));
      if (existing) return { status: "existing", identifier: existing.identifier };
      return { status: "verified", signupToken: encode({ contact: contactOf(contact) }) };
    }),
  signupComplete: ({ signupToken, firstName, lastName }) =>
    later(() => {
      const ticket = decode(signupToken);
      if (typeof ticket?.contact !== "string") throw new ApiError("TOKEN_INVALID", 401);
      if (findAccountByContact(ticket.contact)) throw new ApiError("CONTACT_TAKEN", 409);
      return mockSession(createAccount(ticket.contact, firstName, lastName));
    }),
  loginCode: () => later(() => undefined),
  // L'API refuse un identifiant inconnu ; la maquette entre comme apprenant.
  loginVerify: (identifier) =>
    later(() => mockSession(findAccount(identifier) ?? saveAccount(identifier, null, null, null))),
  logout: () => later(() => undefined),
  recoverIdentifier: () => later(() => undefined),
  verifyEmail: () => later(() => undefined),
  me: (pair) =>
    later((): Me => {
      const a = mockAccountOf(pair);
      return {
        id: a.id,
        identifier: a.identifier,
        firstName: a.firstName,
        lastName: a.lastName,
        phone: a.phone,
        email: a.email,
        hasPassword: false,
        createdAt: a.createdAt,
        roles: [{ role: "STUDENT", campusId: null }],
        student: a.student,
      };
    }),
  updateStudent: (pair, id, fields) =>
    later(() => {
      const student = mockAccountOf(pair).student;
      if (!student || student.id !== id) throw new ApiError("NOT_FOUND", 404);
      Object.assign(student, fields);
      return student;
    }),
};

/** Client à utiliser : l'API si `API_URL` est défini, sinon la maquette. */
export function authApi(): AuthApi {
  const url = apiBaseUrl();
  return url ? httpAuthApi(url) : mockAuthApi;
}
