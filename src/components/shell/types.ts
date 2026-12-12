import type { RoleNav } from "@/config/navigation";
import type { Locale } from "@/i18n/routing";
import type { SideState } from "./sidebar-state";

/** Données sérialisables passées par AppShell (serveur) aux composants client. */
export interface ShellData {
  nav: RoleNav;
  locale: Locale;
  side: SideState;
  /** Libellés résolus par rubrique (clé = NavItem.key). */
  labels: Record<string, { label: string; short: string }>;
  /** Badges par rubrique : valeur et libellé lu par les lecteurs d'écran. */
  badges: Record<string, { count: number; label: string }>;
  user: { name: string; initials: string | null; subtitle: string };
  text: {
    brand: string;
    space: string;
    sealAlt: string;
    publicSite: string;
    myRecord: string;
    logout: string;
    collapse: string;
    expand: string;
  };
}

/** Valeur affichée d'un badge : masqué à 0, « 99+ » au-delà de 99. */
export function badgeText(count: number): string | null {
  if (count <= 0) return null;
  return count > 99 ? "99+" : String(count);
}

/** Anneau de focus des espaces connectés (2 px glory, décalage 2 px). */
export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glory";
