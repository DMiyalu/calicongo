import type { NavIconName } from "@/config/navigation";

/**
 * Icônes au trait des espaces connectés (docs/03-layout-student-home/design/icons/).
 * Elles héritent de la couleur du texte : l'état actif ne change que la couleur.
 * Ne pas les remplacer par une bibliothèque : elles font partie de l'identité de l'espace.
 */
const paths: Record<NavIconName, React.ReactNode> = {
  // Maison arrondie, porte en arche.
  home: (
    <>
      <path d="M4 10.4c0-.6.3-1.1.7-1.5l6-4.7a2.1 2.1 0 0 1 2.6 0l6 4.7c.4.4.7.9.7 1.5v8.1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <path d="M9.6 20.5v-4.3a2.4 2.4 0 0 1 4.8 0v4.3" />
    </>
  ),
  // Livre ouvert.
  courses: (
    <>
      <path d="M12 6.8C10.4 5.5 8.1 4.9 5.2 4.9c-.7 0-1.4 0-2.2.1v13.4c.8-.1 1.5-.1 2.2-.1 2.9 0 5.2.6 6.8 1.9 1.6-1.3 3.9-1.9 6.8-1.9.7 0 1.4 0 2.2.1V5c-.8-.1-1.5-.1-2.2-.1-2.9 0-5.2.6-6.8 1.9z" />
      <path d="M12 6.8v13.4" />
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
  // Toque.
  certificates: (
    <>
      <path d="M2.5 9.2L12 4.8l9.5 4.4L12 13.6z" />
      <path d="M6.3 11.2v4.6c1.6 1.5 3.5 2.3 5.7 2.3s4.1-.8 5.7-2.3v-4.6" />
      <path d="M21.5 9.2v5.3" />
    </>
  ),
  // Boussole : découvrir les programmes.
  onboarding: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.6 8.4l-2 5.2-5.2 2 2-5.2z" />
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

/** Icônes d'interface (header, sections, fil) : même trait que la navigation. */
const uiPaths = {
  bell: (
    <>
      <path d="M6 10a6 6 0 0 1 12 0c0 4.5 2 6 2 6H4s2-1.5 2-6" />
      <path d="M10.3 19.5a2 2 0 0 0 3.4 0" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
} as const;

export type UiIconName = keyof typeof uiPaths;

interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

function Svg({
  size,
  strokeWidth,
  className,
  children,
}: Required<Pick<IconProps, "size" | "strokeWidth">> & {
  className?: string | undefined;
  children: React.ReactNode;
}) {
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
      {children}
    </svg>
  );
}

export function NavIcon({
  name,
  size = 19,
  strokeWidth = 1.7,
  className,
}: IconProps & { name: NavIconName }) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} className={className}>
      {paths[name]}
    </Svg>
  );
}

export function UiIcon({
  name,
  size = 21,
  strokeWidth = 1.7,
  className,
}: IconProps & { name: UiIconName }) {
  return (
    <Svg size={size} strokeWidth={strokeWidth} className={className}>
      {uiPaths[name]}
    </Svg>
  );
}

/** Chevron : gauche par défaut, `right` (carte profil) ou `down` (sections repliables). */
export function ChevronIcon({
  size = 16,
  strokeWidth = 2,
  className,
  direction = "left",
}: IconProps & { direction?: "left" | "right" | "down" }) {
  const d = { left: "M15 6l-6 6 6 6", right: "M9 18l6-6-6-6", down: "M6 9l6 6 6-6" }[direction];
  return (
    <Svg size={size} strokeWidth={strokeWidth} className={className}>
      <path d={d} />
    </Svg>
  );
}
