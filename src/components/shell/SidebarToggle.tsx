"use client";

import { cn } from "@/lib/utils";
import { ChevronIcon } from "./NavIcon";
import { SIDEBAR_COOKIE, type SideState } from "./sidebar-state";
import { focusRing } from "./types";

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Flèche de repli : bouton rond de 26 px posé sur la ligne verticale, à hauteur du
 * header. Le chevron pivote de 180° une fois repliée. Le choix est mémorisé (cookie).
 */
export function SidebarToggle({
  open,
  onChange,
  collapseLabel,
  expandLabel,
}: {
  open: boolean;
  onChange: (next: Exclude<SideState, "auto">) => void;
  collapseLabel: string;
  expandLabel: string;
}) {
  const label = open ? collapseLabel : expandLabel;
  return (
    <button
      type="button"
      onClick={() => {
        const next = open ? "closed" : "open";
        // Préférence d'affichage, non sensible : lue par le layout serveur au prochain rendu.
        document.cookie = `${SIDEBAR_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
        onChange(next);
      }}
      aria-label={label}
      aria-expanded={open}
      title={label}
      className={cn(
        "absolute top-4.75 -right-3.25 z-10 inline-flex size-6.5 items-center justify-center rounded-full border border-toggle-line bg-surface text-shell-ink shadow-sidebar-toggle transition-colors duration-200 hover:bg-nav-hover",
        focusRing,
      )}
    >
      <ChevronIcon
        size={14}
        strokeWidth={2.2}
        className="transition-transform duration-300 side-closed:rotate-180"
      />
    </button>
  );
}
