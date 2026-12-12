import type { Locale } from "@/i18n/routing";
import type { Role } from "@/lib/roles";

const MAX_LENGTH = 512;

/**
 * Page de retour après connexion : seulement l'espace du rôle ou l'inscription
 * au cours, jamais une URL externe (anti redirection ouverte).
 * Retourne un chemin SANS préfixe de locale (ajouté par next-intl).
 */
export function safeNext(lang: Locale, role: Role, next: unknown): string {
  const fallback = `/${role}`;
  if (typeof next !== "string" || next.length > MAX_LENGTH) return fallback;
  if (!next.startsWith(`/${lang}/`) || next.includes("//") || /[\\\s]/.test(next)) {
    return fallback;
  }
  const path = next.slice(lang.length + 1);
  const allowed = [`/${role}`, "/inscription/cours"].some(
    (base) => path === base || path.startsWith(`${base}/`) || path.startsWith(`${base}?`),
  );
  return allowed ? path : fallback;
}
