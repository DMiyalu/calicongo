"use client";

import Image from "next/image";
import { activeItem } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { HeaderActions } from "./HeaderActions";
import { focusRing, type ShellData } from "./types";

/**
 * Header des espaces connectés, à droite de la ligne seulement (ordinateur) et barre du
 * haut (mobile) : un seul élément, pour que le slot `heading` de la page ne soit rendu
 * qu'une fois.
 * - Titre : libellé de la rubrique active (src/config/navigation.ts). Hors navigation,
 *   la page fournit son titre via le slot (<HeaderTitle>).
 * - Sous-titre : fourni par la page via le slot (<HeaderSubtitle>), optionnel.
 * - Coin droit : Notifications et Aide. Pas de recherche.
 */
export function AppHeader({ data, heading }: { data: ShellData; heading: React.ReactNode }) {
  const { nav, labels, text } = data;
  const pathname = usePathname();
  const current = activeItem(nav, pathname);
  const title = current ? (labels[current.key]?.label ?? current.key) : null;

  return (
    <header className="sticky top-0 z-30 flex h-14.5 flex-none items-center gap-2 border-b-3 border-header-line bg-app-bg pr-3 pl-4 lg:static lg:h-16 lg:pr-5 lg:pl-9">
      <Link
        href="/"
        aria-label={text.publicSite}
        className={cn("mr-1 flex-none rounded-full lg:hidden", focusRing)}
      >
        <Image
          src="/images/brand/sceau-cali.png"
          alt={text.sealAlt}
          width={32}
          height={32}
          sizes="40px"
          preload
          className="size-8 rounded-full object-contain"
        />
      </Link>
      <div className="flex min-w-0 flex-1 items-baseline gap-3.5">
        {title ? <HeaderTitle>{title}</HeaderTitle> : null}
        {heading}
      </div>
      <HeaderActions
        notifications={data.notifications}
        notificationsLabel={text.notifications}
        helpLabel={text.help}
      />
    </header>
  );
}

/** Titre de la page (H1) : 18 px sur mobile, 22 px sur ordinateur. */
export function HeaderTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="flex-none truncate font-heading text-lg font-bold tracking-[-0.01em] text-navy lg:text-[22px]">
      {children}
    </h1>
  );
}

/** Ligne de contexte à droite du titre (ordinateur), tronquée si besoin. Masquée sur mobile. */
export function HeaderSubtitle({ children }: { children: React.ReactNode }) {
  return <p className="hidden min-w-0 truncate text-sm text-shell-muted lg:block">{children}</p>;
}
