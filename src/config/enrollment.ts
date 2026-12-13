/**
 * Règles du parcours d'inscription (docs/06-student-enrollment/PROMPT.md §6 et §7).
 */

/** Durée de la réservation d'une place, à partir du passage à l'étape Paiement. */
export const HOLD_MINUTES = 20;

/** Seuil « peu de places » (pastille orange), inclus. */
export const FEW_SEATS_THRESHOLD = 5;

/**
 * Affectation automatique dans une classe et une salle après le paiement. À `true`, le
 * webhook appelle la stratégie `autoAssign`, qui n'est pas encore écrite (elle renvoie
 * null : l'inscription reste en attente). L'algorithme viendra avec l'espace Administration.
 */
export const AUTO_ASSIGN = false;

/** Attente du mobile money : interrogation du statut toutes les 3 s, pendant 2 min. */
export const POLL_INTERVAL_MS = 3_000;
export const POLL_MAX_MS = 120_000;

/** Annonces du compte à rebours aux lecteurs d'écran (minutes restantes). */
export const COUNTDOWN_ANNOUNCE_MINUTES = [5, 1] as const;

/** Préfixe des numéros de reçu : CALI-2026-04821. */
export const RECEIPT_PREFIX = "CALI";
