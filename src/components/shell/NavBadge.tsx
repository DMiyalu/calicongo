"use client";

import { useLiveBadge } from "./live-badges";
import { badgeText, type Counter } from "./types";

/**
 * Compteur d'une rubrique (sidebar ou onglet mobile) : la valeur en direct si un module
 * l'a publiée (live-badges), sinon celle du serveur. Masqué à 0.
 */
export function NavBadge({
  itemKey,
  badge,
  className,
}: {
  itemKey: string;
  badge: Counter | undefined;
  className: string;
}) {
  const live = useLiveBadge(itemKey);
  const value = live ?? badge;
  const shown = value ? badgeText(value.count) : null;
  if (!value || !shown) return null;
  return (
    <span className={className}>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value.label}</span>
    </span>
  );
}
