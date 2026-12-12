import type { SpaceRole } from "@/lib/roles";

/**
 * Navigation des espaces connectés, PAR PROFIL. La coque (src/components/shell/) ne
 * connaît aucun profil : elle lit uniquement cette configuration. Ajouter une rubrique =
 * une ligne ici + une page dans src/app/[locale]/(mycali)/<profil>/.
 */

export type NavIconName =
  "home" | "courses" | "chats" | "payments" | "certificates" | "profile" | "logout";

export interface NavItem {
  /** Identifiant stable : 'home', 'courses'… */
  key: string;
  /** Relatif à la base du profil : '' pour l'accueil, '/cours'… */
  href: string;
  icon: NavIconName;
  /** Clé next-intl (sous `shell`), ex. 'nav.courses'. */
  labelKey: ShellLabelKey;
  /** Libellé court pour l'onglet mobile. */
  shortLabelKey?: ShellLabelKey;
  /** Groupe principal, « Mon dossier », ou carte profil en bas de la sidebar. */
  group: "main" | "record" | "profile";
  /** Onglet mobile, accessible depuis Profile, ou absent sur mobile. */
  mobile: "tab" | "profile" | "none";
  /** Source du badge, si besoin. */
  badge?: "unreadChats";
}

export type ShellLabelKey =
  | "nav.home"
  | "nav.courses"
  | "nav.chats"
  | "nav.payments"
  | "nav.paymentsShort"
  | "nav.certificates"
  | "nav.profile";

export interface RoleNav {
  /** '/apprenant', '/formateur'… (sans préfixe de locale). */
  base: string;
  /** Clé next-intl (sous `shell`) : « Espace apprenant »… */
  spaceLabelKey: `space.${SpaceRole}`;
  /** Profile (group 'profile') = carte profil en bas, toujours présente. */
  items: readonly NavItem[];
  /**
   * Pages de l'espace hors menu (relatives à la base, sous-pages comprises), ouvertes
   * depuis une page : '/inscription'. Le header n'a pas de titre de rubrique pour elles.
   */
  extraRoutes?: readonly string[];
}

const home: NavItem = {
  key: "home",
  href: "",
  icon: "home",
  labelKey: "nav.home",
  group: "main",
  mobile: "tab",
};

const profile: NavItem = {
  key: "profile",
  href: "/profile",
  icon: "profile",
  labelKey: "nav.profile",
  group: "profile",
  mobile: "tab",
};

export const NAVIGATION: Record<SpaceRole, RoleNav> = {
  apprenant: {
    base: "/apprenant",
    spaceLabelKey: "space.apprenant",
    items: [
      home,
      {
        key: "courses",
        href: "/cours",
        icon: "courses",
        labelKey: "nav.courses",
        group: "main",
        mobile: "tab",
      },
      {
        key: "chats",
        href: "/chats",
        icon: "chats",
        labelKey: "nav.chats",
        group: "main",
        mobile: "tab",
        badge: "unreadChats",
      },
      {
        key: "payments",
        href: "/paiements",
        icon: "payments",
        labelKey: "nav.payments",
        shortLabelKey: "nav.paymentsShort",
        group: "record",
        mobile: "tab",
      },
      {
        key: "certificates",
        href: "/certificats",
        icon: "certificates",
        labelKey: "nav.certificates",
        group: "record",
        mobile: "profile",
      },
      profile,
    ],
    extraRoutes: ["/inscription"],
  },
  formateur: { base: "/formateur", spaceLabelKey: "space.formateur", items: [home, profile] },
  entreprise: { base: "/entreprise", spaceLabelKey: "space.entreprise", items: [home, profile] },
  tuteur: { base: "/tuteur", spaceLabelKey: "space.tuteur", items: [home, profile] },
};

/** Chemin complet (sans locale) d'une rubrique. */
export function itemPath(nav: RoleNav, item: NavItem): string {
  return `${nav.base}${item.href}`;
}

/**
 * Rubrique active pour un chemin (sans locale) : la plus longue correspondance, pour
 * qu'une sous-page (/apprenant/cours/123) garde « Mes cours » actif. L'accueil (href '')
 * n'est actif que sur la base exacte.
 */
export function activeItem(nav: RoleNav, pathname: string): NavItem | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  let best: NavItem | undefined;
  for (const item of nav.items) {
    const full = itemPath(nav, item);
    const match = item.href === "" ? path === full : path === full || path.startsWith(`${full}/`);
    if (match && (!best || item.href.length > best.href.length)) best = item;
  }
  return best;
}
