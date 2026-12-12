import type { AssessmentKey } from "@/server/learner/course-types";

/**
 * Règles de calcul de « Mes cours » (docs/04-student-courses/PROMPT.md §6) qui restent à
 * confirmer par l'école. Les valeurs ci-dessous sont PROVISOIRES.
 */

/**
 * Un retard compte-t-il comme une présence dans le taux de présence ?
 * TODO école : à confirmer (le mock et les maquettes disent oui).
 */
export const LATE_COUNTS_AS_PRESENT = true;

/**
 * Pondération des 4 évaluations dans la moyenne (sur 100). Seules les évaluations
 * publiées comptent ; leurs poids sont renormalisés.
 * TODO école : pondération inconnue, poids égaux en attendant.
 */
export const ASSESSMENT_WEIGHTS: Record<AssessmentKey, number> = {
  quiz1: 25,
  quiz2: 25,
  presentation: 25,
  final: 25,
};

/**
 * Échelle des lettres : la première ligne dont le seuil est atteint (note sur 100).
 * TODO école : échelle inconnue, seuils provisoires (84 → B, 91 → A, comme la maquette).
 */
export const LETTER_SCALE: readonly { min: number; letter: string }[] = [
  { min: 90, letter: "A" },
  { min: 80, letter: "B" },
  { min: 70, letter: "C" },
  { min: 60, letter: "D" },
  { min: 0, letter: "F" },
];

export interface GradingConfig {
  lateCountsAsPresent: boolean;
  weights: Record<AssessmentKey, number>;
  scale: readonly { min: number; letter: string }[];
}

export const GRADING: GradingConfig = {
  lateCountsAsPresent: LATE_COUNTS_AS_PRESENT,
  weights: ASSESSMENT_WEIGHTS,
  scale: LETTER_SCALE,
};
