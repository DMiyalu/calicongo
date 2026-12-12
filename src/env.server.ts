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

/**
 * URL de base de l'API CALI, préfixe `/api/v1` compris (en local :
 * `http://localhost:4000/api/v1`). Absente : l'authentification tourne en maquette.
 */
export function apiBaseUrl(): string | undefined {
  const raw = process.env.API_URL?.trim();
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`API_URL invalide : ${raw}`);
  }
  if (isProduction && url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("API_URL doit être en https en production.");
  }
  return raw;
}

export type LearnerHomeDemo = "inscrit" | "sans_programme";

/**
 * Cas affiché par l'adaptateur de démonstration de l'accueil Apprenant
 * (src/server/learner/home.mock.ts) : `inscrit` (par défaut) ou `sans_programme`.
 * Sans effet une fois l'accueil branché sur l'API.
 */
export function learnerHomeDemo(): LearnerHomeDemo {
  return process.env.LEARNER_HOME_DEMO?.trim() === "sans_programme" ? "sans_programme" : "inscrit";
}
