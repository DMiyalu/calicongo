"use client";

import { cn } from "@/lib/utils";
import { ChevronIcon } from "./NavIcon";
import { SIDEBAR_COOKIE, type SideState } from "./sidebar-state";
import { focusRing } from "./types";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Bouton rond qui ouvre ou replie la sidebar, et mémorise le choix (cookie). */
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
        "inline-flex size-9 flex-none items-center justify-center rounded-full border border-shell-line bg-surface text-navy shadow-sidebar-toggle transition-colors hover:bg-shell-hover",
        focusRing,
      )}
    >
      <ChevronIcon className="transition-transform duration-350 side-closed:rotate-180" />
    </button>
  );
}
