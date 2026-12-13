/**
 * Tarifs des programmes (docs/06-student-enrollment/PROMPT.md §6). Le prix vient
 * TOUJOURS du serveur : le client n'envoie jamais de montant. Pas de coupon.
 */

/** Frais d'un niveau de CALI Classic English, en dollars américains. */
export const CLASSIC_LEVEL_PRICE_USD = 305;

/** Programme dont un niveau coûte `CLASSIC_LEVEL_PRICE_USD`. */
export const CLASSIC_PROGRAM_ID = "cali-classic-english";

/** Faits du programme affichés par l'accueil et le parcours d'inscription. */
export const CLASSIC_PROGRAM = {
  /** Foundation, puis Level 1 à 7. */
  levels: 8,
  firstLevel: "Foundation",
  lastLevel: "Level 7",
  weeksPerLevel: 10,
} as const;

/** Frais d'un niveau, en cents (les montants sont stockés en cents). */
export function levelPriceCents(programId: string): number | null {
  return programId === CLASSIC_PROGRAM_ID ? CLASSIC_LEVEL_PRICE_USD * 100 : null;
}
