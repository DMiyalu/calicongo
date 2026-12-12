import { focusRing } from "@/components/shell/types";
import { cn } from "@/lib/utils";

/**
 * Styles partagés des pages des espaces connectés (tous profils) : cartes claires,
 * boutons rectangulaires. Couleurs et rayons : tokens de globals.css.
 */

/** Carte : fond blanc, bordure 1 px, rayon 8 px, sans ombre. */
export const shellCard = "rounded-shell-card border border-shell-line bg-surface";

/** Carte cliquable : la bordure passe en or au survol (ni ombre ni soulèvement). */
export const shellCardHover = "transition-[border-color] duration-300 hover:border-gold";

const button = cn(
  "inline-flex h-9 items-center justify-center gap-2 rounded-shell-btn px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-200",
  focusRing,
);

/** Bouton principal : navy plein. */
export const buttonPrimary = cn(button, "bg-navy text-white hover:bg-glory");

/** Bouton secondaire : fond blanc, contour gris. */
export const buttonOutline = cn(
  button,
  "border border-button-line bg-surface text-shell-ink hover:bg-row-hover",
);

/** Action secondaire à droite d'un titre de section : bouton contour de 32 px. */
export const buttonOutlineSmall = cn(buttonOutline, "h-8 px-3 text-[13px]");

/** Lien d'action en texte (mobile) : bleu glory, 600. */
export const buttonLink = cn(
  "rounded-shell-btn text-sm font-semibold text-glory hover:underline",
  focusRing,
);
