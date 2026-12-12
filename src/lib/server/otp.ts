/**
 * Codes à usage unique. MODE MAQUETTE : aucun code n'est généré ni envoyé ;
 * l'API se chargera de l'envoi et de la vérification.
 */
export const OTP_TTL_MS = 10 * 60 * 1000;
/** Délai d'affichage (secondes) avant de proposer le renvoi du code. */
export const RESEND_DELAY = 45;

export type Purpose = "login" | "signup";
