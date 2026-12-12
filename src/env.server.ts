import { isProduction } from "@/env";

/**
 * Variables SERVEUR uniquement (jamais importées par un composant client).
 * Lecture paresseuse : l'absence de secret n'échoue qu'au premier usage,
 * pas au build (qui n'a pas accès aux secrets de production).
 */
const DEV_SESSION_SECRET = "cali-dev-only-secret-never-used-in-production";

/** Clé HMAC des cookies signés (≥ 32 caractères, obligatoire en production). */
export function sessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return fromEnv;
  if (isProduction) {
    throw new Error("SESSION_SECRET manquant ou trop court (32 caractères minimum).");
  }
  return DEV_SESSION_SECRET;
}
