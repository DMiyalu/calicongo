import { z } from "zod";
import {
  countryIsos,
  defaultCountry,
  findCountry,
  isValidNationalNumber,
} from "@/content/countries";

export const channels = ["sms", "email"] as const;
export type Channel = (typeof channels)[number];

/** Regex de la spec, appliquée à la valeur sans les espaces autour. */
export const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function isValidEmail(raw: string): boolean {
  return EMAIL_RE.test(raw.trim());
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Identifiant de connexion : téléphone (indicatif + suite du numéro) OU e-mail,
 * selon le canal choisi. Messages d'erreur = clés de `auth.errors`.
 * Le même schéma valide le formulaire et l'action serveur.
 */
export const identityFields = {
  channel: z.enum(channels),
  country: z.enum(countryIsos),
  national: z.string().max(15, { message: "phone" }),
  email: z.string().max(254, { message: "email" }),
};

export const identitySchema = z.strictObject(identityFields).superRefine((v, ctx) => {
  if (v.channel === "sms" && !isValidNationalNumber(v.country, v.national)) {
    ctx.addIssue({ code: "custom", path: ["national"], message: "phone" });
  }
  if (v.channel === "email" && !isValidEmail(v.email)) {
    ctx.addIssue({ code: "custom", path: ["email"], message: "email" });
  }
});

export type IdentityValues = z.infer<typeof identitySchema>;

export const identityDefaults: IdentityValues = {
  channel: "sms",
  country: defaultCountry,
  national: "",
  email: "",
};

/** Forme canonique côté serveur : `+243812345678` ou e-mail en minuscules. */
export function toIdentifier(v: IdentityValues): string {
  if (v.channel === "email") return normalizeEmail(v.email);
  return `+${findCountry(v.country)?.dial ?? ""}${v.national}`;
}

/** Contact au format de l'API : `{ phone }` (E.164) ou `{ email }`. */
export function toContact(v: IdentityValues): { phone: string } | { email: string } {
  return v.channel === "email" ? { email: toIdentifier(v) } : { phone: toIdentifier(v) };
}

/** Affichage de l'identifiant saisi, ex. « +243 812345678 ». */
export function displayIdentifier(v: IdentityValues): string {
  if (v.channel === "email") return v.email.trim();
  return `+${findCountry(v.country)?.dial ?? ""} ${v.national}`;
}

export const otpCodeSchema = z.string().regex(/^\d{6}$/, { message: "code" });

/**
 * Identifiant CALI : `CE` + 2 chiffres + `-` + 5 ou 6 chiffres (ex. `CE27-00042`).
 * Minuscules, espaces et tiret oublié sont tolérés à la saisie.
 */
export const CALI_ID_RE = /^CE\d{2}-\d{5,6}$/;

/** Forme canonique de l'identifiant CALI, ou null s'il n'a pas le bon format. */
export function normalizeCaliId(raw: string): string | null {
  const compact = raw.toUpperCase().replace(/\s+/g, "");
  const m = /^CE(\d{2})-?(\d{5,6})$/.exec(compact);
  return m ? `CE${m[1]}-${m[2]}` : null;
}

export const caliIdSchema = z
  .string()
  .max(20, { message: "caliId" })
  .transform((v, ctx) => {
    const id = normalizeCaliId(v);
    if (!id) {
      ctx.addIssue({ code: "custom", message: "caliId" });
      return z.NEVER;
    }
    return id;
  });
