import { z } from "zod";

/**
 * Seul point d'accès aux variables d'environnement (règle ESLint
 * `no-restricted-properties`). Les valeurs sont validées au démarrage : une
 * variable invalide fait échouer le build plutôt que de casser en production.
 *
 * Les variables NEXT_PUBLIC_* sont lues une par une, littéralement, pour que
 * Next.js puisse les remplacer dans le bundle client. Ne jamais mettre de
 * secret dans une variable NEXT_PUBLIC_*.
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.url().default("https://calicongo.org"),
  NEXT_PUBLIC_ZOLA_PROVIDER: z.enum(["scripted", "api"]).default("scripted"),
});

const parsed = schema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  NEXT_PUBLIC_ZOLA_PROVIDER: process.env.NEXT_PUBLIC_ZOLA_PROVIDER || undefined,
});

if (!parsed.success) {
  throw new Error(`Variables d'environnement invalides :\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
