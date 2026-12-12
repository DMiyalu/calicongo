import { cn } from "@/lib/utils";

/** Élément de la sidebar : 38 px, padding 0 12 px, gap 12 px, rayon 6, libellé de 14 px. */
export const sideItem =
  "relative flex h-9.5 w-full items-center gap-3 rounded-shell-item px-3 text-left text-sm transition-colors duration-200 hover:bg-nav-hover side-closed:justify-center side-closed:px-0";

/** Barre or de 3 px collée à gauche de l'élément actif (top/bottom : 8 px). */
export function ActiveBar({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute top-2 bottom-2 left-0 w-0.75 rounded-r-[3px] bg-gold transition-opacity duration-200",
        active ? "opacity-100" : "opacity-0",
      )}
    />
  );
}
