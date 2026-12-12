import { z } from "zod";
import { cityIds, communesOf } from "@/content/places";
import { roles } from "@/lib/roles";

/** Lettres de toutes les langues, apostrophe, espace, point et tiret ; 50 caractères max. */
const NAME_RE = /^\p{L}[\p{L}\p{M}' .-]{0,49}$/u;

/** Nettoyage d'un nom : NFC, espaces réduits, apostrophe typographique unifiée. */
export function normalizeName(raw: string): string {
  return raw.normalize("NFC").replace(/[’ʼ]/g, "'").replace(/\s+/g, " ").trim();
}

const personName = (optional = false) =>
  z
    .string()
    .max(100, { message: "name" })
    .superRefine((v, ctx) => {
      const name = normalizeName(v);
      if (!name) {
        if (!optional) ctx.addIssue({ code: "custom", message: "required" });
        return;
      }
      if (!NAME_RE.test(name)) ctx.addIssue({ code: "custom", message: "name" });
    });

export const MIN_AGE = 5;
export const MAX_AGE = 100;

/** Date réelle (pas de 31 février) et âge entre MIN_AGE et MAX_AGE ans. */
export function isValidBirthDate(day: number, month: number, year: number, now = new Date()) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return false;
  }
  let age = now.getUTCFullYear() - year;
  const beforeBirthday =
    now.getUTCMonth() < month - 1 || (now.getUTCMonth() === month - 1 && now.getUTCDate() < day);
  if (beforeBirthday) age -= 1;
  return age >= MIN_AGE && age <= MAX_AGE;
}

const datePart = z.string().regex(/^\d{0,4}$/, { message: "birthDate" });

/** Étape 2 de l'inscription. Messages d'erreur = clés de `auth.errors`. */
export const profileSchema = z
  .strictObject({
    firstName: personName(),
    lastName: personName(),
    postName: personName(true),
    birthDay: datePart,
    birthMonth: datePart,
    birthYear: datePart,
    city: z.union([z.literal(""), z.enum(cityIds)]),
    commune: z.string().max(40),
  })
  .superRefine((v, ctx) => {
    const parts = ["birthDay", "birthMonth", "birthYear"] as const;
    const missing = parts.filter((p) => !v[p]);
    if (missing.length) {
      ctx.addIssue({ code: "custom", path: [missing[0] ?? "birthDay"], message: "birthDate" });
    } else if (!isValidBirthDate(Number(v.birthDay), Number(v.birthMonth), Number(v.birthYear))) {
      ctx.addIssue({ code: "custom", path: ["birthDay"], message: "birthDate" });
    }
    if (!v.city) {
      ctx.addIssue({ code: "custom", path: ["city"], message: "required" });
    } else if (!communesOf(v.city).includes(v.commune)) {
      ctx.addIssue({ code: "custom", path: ["commune"], message: "required" });
    }
  });

export type ProfileValues = z.infer<typeof profileSchema>;

export const profileDefaults: ProfileValues = {
  firstName: "",
  lastName: "",
  postName: "",
  birthDay: "",
  birthMonth: "",
  birthYear: "",
  city: "",
  commune: "",
};

export const roleSchema = z.enum(roles);
