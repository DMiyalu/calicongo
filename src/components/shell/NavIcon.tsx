import type { NavIconName } from "@/config/navigation";

/**
 * Icônes au trait des espaces connectés (docs/02-layout-navigation/design/icons/).
 * Elles héritent de la couleur du texte : l'état actif ne change que la couleur.
 * Ne pas les remplacer par une bibliothèque : elles font partie de l'identité de l'espace.
 */
const paths: Record<NavIconName, React.ReactNode> = {
  home: (
    <path d="M3.5 10.3L12 3.8l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-5.2a1.3 1.3 0 0 0-1.3-1.3h-3.4a1.3 1.3 0 0 0-1.3 1.3v5.2H5A1.5 1.5 0 0 1 3.5 19z" />
  ),
  courses: (
    <>
      <path d="M2.5 9.2L12 4.8l9.5 4.4L12 13.6z" />
      <path d="M6.3 11.2v4.6c1.6 1.5 3.5 2.3 5.7 2.3s4.1-.8 5.7-2.3v-4.6" />
      <path d="M21.5 9.2v5.3" />
    </>
  ),
  chats: (
    <>
      <path d="M20.5 11.6a8 8 0 0 1-11.7 7.1L3.8 20l1.4-4.5a8 8 0 1 1 15.3-3.9z" />
      <path d="M8.6 11.8h.01M12.2 11.8h.01M15.8 11.8h.01" strokeWidth={2.4} />
    </>
  ),
  payments: (
    <>
      <path d="M4 7.5V6.7A2.2 2.2 0 0 1 6.2 4.5H16.5v3" />
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.2" />
      <path d="M20.5 11.5h-3.7a2 2 0 0 0 0 4h3.7" />
    </>
  ),
  certificates: (
    <>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M8.7 13.4L7.3 20.5l4.7-2.3 4.7 2.3-1.4-7.1" />
      <path d="M12 6.8v4.4M9.8 9h4.4" strokeWidth={1.4} />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8.3" r="3.8" />
      <path d="M4.8 20.3a7.2 7.2 0 0 1 14.4 0" />
    </>
  ),
  logout: (
    <>
      <path d="M14.5 4h3.8A1.7 1.7 0 0 1 20 5.7v12.6a1.7 1.7 0 0 1-1.7 1.7h-3.8" />
      <path d="M10 16.5L5.5 12 10 7.5M5.5 12H15.5" />
    </>
  ),
};

interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function NavIcon({
  name,
  size = 22,
  strokeWidth = 1.6,
  className,
}: IconProps & { name: NavIconName }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

/** Chevron du bouton de bascule (pointe à gauche) et de la carte profil (`right`). */
export function ChevronIcon({
  size = 16,
  className,
  right = false,
}: IconProps & { right?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={right ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} />
    </svg>
  );
}
