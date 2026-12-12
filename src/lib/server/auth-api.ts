import { randomUUID } from "node:crypto";
import { apiBaseUrl } from "@/env.server";
import type { Locale } from "@/i18n/routing";
import type { Role } from "@/lib/roles";
import type { Channel } from "@/lib/schemas/identity";
import { createAccount, findAccount, type AccountStatus } from "./accounts";
import type { Purpose } from "./otp";

/**
 * Client de l'API d'authentification. Contrat complet : docs/api/auth.md.
 *
 * - `API_URL` défini  → appels HTTP à l'API (httpAuthApi).
 * - `API_URL` absent  → maquette en mémoire (mockAuthApi) : seul le format est
 *   vérifié, tout code de 6 chiffres passe, un numéro sans compte entre comme apprenant.
 *
 * Les deux respectent la même interface : brancher l'API = définir `API_URL`.
 */

export interface ApiUser {
  id: string;
  role: Role;
  status: AccountStatus;
}

export interface SendCodeInput {
  purpose: Purpose;
  channel: Channel;
  /** `+243812345678` (E.164) ou e-mail en minuscules. */
  destination: string;
  /** Obligatoire pour `signup`. */
  role?: Role | undefined;
}

export interface SendCodeResult {
  requestId: string;
  expiresIn: number;
  resendIn: number;
}

export type VerifyCodeResult =
  | { status: "authenticated"; accessToken: string; expiresIn: number; user: ApiUser }
  | { status: "signup_required"; signupToken: string; expiresIn: number };

export interface RegisterInput {
  firstName: string;
  lastName: string;
  postName: string | null;
  /** AAAA-MM-JJ */
  birthDate: string;
  commune: string;
}

export type AuthenticatedResult = Extract<VerifyCodeResult, { status: "authenticated" }>;

/** Codes d'erreur du contrat (champ `error` des réponses 4xx). */
export type ApiErrorCode =
  | "validation_error"
  | "invalid_destination"
  | "account_not_found"
  | "invalid_code"
  | "code_expired"
  | "signup_token_invalid"
  | "unauthorized"
  /** Réseau, délai dépassé, 5xx ou réponse illisible. */
  | "unavailable";

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status: number,
  ) {
    super(`API ${status} ${code}`);
    this.name = "ApiError";
  }
}

export interface AuthApi {
  sendCode(input: SendCodeInput, lang: Locale): Promise<SendCodeResult>;
  verifyCode(requestId: string, code: string, remember: boolean): Promise<VerifyCodeResult>;
  register(signupToken: string, input: RegisterInput): Promise<AuthenticatedResult>;
  logout(accessToken: string): Promise<void>;
}

const TIMEOUT_MS = 10_000;
const knownCodes = new Set<string>([
  "validation_error",
  "invalid_destination",
  "account_not_found",
  "invalid_code",
  "code_expired",
  "signup_token_invalid",
  "unauthorized",
]);

/** Client HTTP : `baseUrl` = valeur de `API_URL`, ex. `https://api.calicongo.org/v1`. */
export function httpAuthApi(baseUrl: string, fetcher: typeof fetch = fetch): AuthApi {
  const root = baseUrl.replace(/\/+$/, "");

  async function call<T>(
    path: string,
    body: unknown,
    options: { token?: string; lang?: Locale } = {},
  ): Promise<T> {
    let res: Response;
    try {
      res = await fetcher(`${root}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(options.lang ? { "Accept-Language": options.lang } : {}),
          ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        },
        body: body === undefined ? null : JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ApiError("unavailable", 0);
    }
    if (res.status === 204) return undefined as T;
    const data: unknown = await res.json().catch(() => null);
    if (res.ok && data !== null) return data as T;
    const code = (data as { error?: unknown } | null)?.error;
    if (res.status < 500 && typeof code === "string" && knownCodes.has(code)) {
      throw new ApiError(code as ApiErrorCode, res.status);
    }
    throw new ApiError("unavailable", res.status);
  }

  return {
    sendCode: (input, lang) => call<SendCodeResult>("/auth/otp/send", input, { lang }),
    verifyCode: (requestId, code, remember) =>
      call<VerifyCodeResult>("/auth/otp/verify", { requestId, code, remember }),
    register: (signupToken, input) =>
      call<AuthenticatedResult>("/auth/register", input, { token: signupToken }),
    logout: (accessToken) => call<void>("/auth/logout", undefined, { token: accessToken }),
  };
}

/* ------------------------------------------------------------------ */
/* Maquette (sans API) : sans état, sauf les comptes créés en mémoire. */
/* ------------------------------------------------------------------ */

const MOCK_TTL = { code: 600, signup: 900, session: 60 * 60 * 24 * 30 };

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
function decode(value: string): Record<string, unknown> | null {
  try {
    return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function mockSession(user: ApiUser): AuthenticatedResult {
  return { status: "authenticated", accessToken: "", expiresIn: MOCK_TTL.session, user };
}

/** Une exception devient une promesse rejetée, comme avec fetch. */
const later = <R>(fn: () => R): Promise<R> => Promise.resolve().then(fn);

export const mockAuthApi: AuthApi = {
  // Aucun code envoyé. Le requestId porte la demande (la maquette n'a pas de stockage).
  sendCode: (input) =>
    later(() => ({
      requestId: encode({ ...input, nonce: randomUUID() }),
      expiresIn: MOCK_TTL.code,
      resendIn: 45,
    })),
  verifyCode: (requestId) =>
    later((): VerifyCodeResult => {
      const req = decode(requestId);
      if (typeof req?.destination !== "string") throw new ApiError("code_expired", 410);
      const existing = findAccount(req.destination);
      if (existing) return mockSession({ ...existing, id: existing.identifier });
      // L'API répondra account_not_found dès l'envoi ; la maquette entre comme apprenant.
      if (req.purpose === "login") {
        return mockSession({ id: req.destination, role: "apprenant", status: "actif" });
      }
      return {
        status: "signup_required",
        signupToken: encode({ destination: req.destination, role: req.role }),
        expiresIn: MOCK_TTL.signup,
      };
    }),
  register: (signupToken, input) =>
    later(() => {
      const ticket = decode(signupToken);
      if (typeof ticket?.destination !== "string" || typeof ticket.role !== "string") {
        throw new ApiError("signup_token_invalid", 401);
      }
      const account =
        findAccount(ticket.destination) ??
        createAccount(ticket.destination, ticket.role as Role, input);
      return mockSession({ ...account, id: account.identifier });
    }),
  logout: () => later(() => undefined),
};

/** Client à utiliser : l'API si `API_URL` est défini, sinon la maquette. */
export function authApi(): AuthApi {
  const url = apiBaseUrl();
  return url ? httpAuthApi(url) : mockAuthApi;
}
