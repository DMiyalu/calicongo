/**
 * État mémorisé de la sidebar (cookie lisible côté serveur : pas de clignotement).
 * `auto` = aucun choix : repliée de 1024 à 1279 px, ouverte au-delà (variantes CSS
 * `side-open` / `side-closed` de globals.css).
 */
export type SideState = "open" | "closed" | "auto";

export const SIDEBAR_COOKIE = "cali_sidebar";

export function parseSide(value: string | undefined): SideState {
  return value === "open" || value === "closed" ? value : "auto";
}
