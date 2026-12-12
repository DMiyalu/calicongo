/** Champ texte ou liste : 54px, coins de 12px, bordure de 1,5px, halo `glory` au focus. */
export const fieldClass =
  "h-[54px] w-full min-w-0 rounded-xl border-[1.5px] border-field bg-white px-4 text-base text-navy transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-placeholder focus:border-glory focus:shadow-focus aria-invalid:border-error";

/** Libellé au-dessus d'un champ. */
export const labelClass = "text-sm font-semibold text-navy";

/** Aide ou erreur sous un champ. */
export const hintClass = "text-[13px] text-muted";
export const errorClass = "text-[13px] text-error";

/** Bouton principal : pilule de 56px, flèche qui avance de 3px au survol. */
export const primaryButtonClass =
  "group/btn flex h-14 w-full items-center justify-center gap-3 rounded-full bg-navy text-base font-bold text-white transition-colors duration-300 hover:bg-glory disabled:cursor-not-allowed disabled:bg-disabled";

/** Titre d'étape (h1) : Plus Jakarta Sans 800. */
export const titleClass = "font-heading font-extrabold text-navy outline-none";

/** Paragraphe d'introduction d'une étape. */
export const introClass = "text-base leading-[1.55] text-slate";
