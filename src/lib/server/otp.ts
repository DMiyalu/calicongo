/** Délai (secondes) avant de proposer le renvoi d'un code : limite de l'API, 1 code par minute. */
export const RESEND_DELAY = 60;

/** Durée de vie d'un code (secondes). */
export const CODE_TTL = 300;

export type Purpose = "login" | "signup";
