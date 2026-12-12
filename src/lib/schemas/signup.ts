import { z } from "zod";
import { communeValues } from "@/content/communes";
import { roles } from "@/lib/roles";

/** Longueur maximale d'un prénom, nom ou post-nom (limite de l'API). */
export const NAME_MAX = 50;

/** Lettres de toutes les langues, apostrophe, espace, point et tiret ; 50 caractères max. */
const NAME_RE = /^\p{L}[\p{L}\p{M}' .-]{0,49}$/u;

/** Nettoyage d'un nom : NFC, espaces réduits, apostrophe typographique unifiée. */
export function normalizeName(raw: string): string {
  return raw.normalize("NFC").replace(/[’ʼ]/g, "'").replace(/\s+/g, " ").trim();
}

const personName = (optional = false) =>
  z
    .string()
    .max(120, { message: "name" })
    .superRefine((v, ctx) => {
      const name = normalizeName(v);
      if (!name) {
        if (!optional) ctx.addIssue({ code: "custom", message: "required" });
        return;
      }
      if (!NAME_RE.test(name)) ctx.addIssue({ code: "custom", message: "name" });
    });

/** Années proposées : de l'année courante moins 4 jusqu'à 1940. */
export const FIRST_BIRTH_YEAR = 1940;
export const YOUNGEST_OFFSET = 4;

export function birthYears(now = new Date()): number[] {
  const last = now.getUTCFullYear() - YOUNGEST_OFFSET;
  return Array.from({ length: last - FIRST_BIRTH_YEAR + 1 }, (_, i) => last - i);
}

/** Date réelle (pas de 31 février) dans la plage d'années proposée. */
export function isValidBirthDate(day: number, month: number, year: number, now = new Date()) {
  if (year < FIRST_BIRTH_YEAR || year > now.getUTCFullYear() - YOUNGEST_OFFSET) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Date au format AAAA-MM-JJ. */
export function toBirthDate(day: string, month: string, year: string): string {
  return `${year.padStart(4, "0")}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

const datePart = z.string().regex(/^\d{0,4}$/, { message: "birthDate" });

/** Étape 2 de la création de compte. Messages d'erreur = clés de `authFlow.errors`. */
export const profileSchema = z
  .strictObject({
    firstName: personName(),
    lastName: personName(),
    postName: personName(true),
    birthDay: datePart,
    birthMonth: datePart,
    birthYear: datePart,
    commune: z.string().max(40),
  })
  .superRefine((v, ctx) => {
    const parts = ["birthDay", "birthMonth", "birthYear"] as const;
    const missing = parts.filter((p) => !v[p]);
    if (missing.length) {
      ctx.addIssue({ code: "custom", path: [missing[0] ?? "birthDay"], message: "required" });
    } else if (!isValidBirthDate(Number(v.birthDay), Number(v.birthMonth), Number(v.birthYear))) {
      ctx.addIssue({ code: "custom", path: ["birthDay"], message: "birthDate" });
    }
    if (!communeValues.includes(v.commune)) {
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
  commune: "",
};

export const roleSchema = z.enum(roles);
