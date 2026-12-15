"use client";

import Image from "next/image";
import { highlightedItem, itemPath, type NavItem } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { LogoutButton } from "./LogoutButton";
import { NavIcon } from "./NavIcon";
import { ProfileCard } from "./ProfileCard";
import { NavBadge } from "./NavBadge";
import { ActiveBar, sideItem } from "./SideItem";
import { focusRing, type ShellData } from "./types";

/**
 * Sidebar plate (ordinateur), séparée du contenu par une ligne verticale du haut jusqu'en
 * bas de l'écran. Toujours repliée (64 px, icônes seules) : elle s'ouvre (248 px) au
 * survol ou au clavier (:hover / focus clavier, variantes side-open / side-closed de
 * globals.css), en surimpression sur le contenu, et se referme dès qu'on la quitte. Lit uniquement la configuration du profil.
 */
export function Sidebar({ data }: { data: ShellData }) {
  const { nav, labels, badges, user, text } = data;
  const pathname = usePathname();
  const current = highlightedItem(nav, pathname);
  const main = nav.items.filter((item) => item.group === "main");
  const record = nav.items.filter((item) => item.group === "record");
  const profile = nav.items.find((item) => item.group === "profile");

  const renderItem = (item: NavItem) => {
    const active = current?.key === item.key;
    const label = labels[item.key]?.label ?? item.key;
    const badge = badges[item.key];
    return (
      <li key={item.key}>
        <Link
          href={itemPath(nav, item)}
          aria-current={active ? "page" : undefined}
          className={cn(
            sideItem,
            active ? "bg-nav-active font-semibold text-navy" : "text-shell-ink",
            focusRing,
          )}
        >
          <ActiveBar active={active} />
          <NavIcon name={item.icon} className="flex-none" />
          <span className="flex-1 truncate side-closed:sr-only">{label}</span>
          <NavBadge
            itemKey={item.key}
            badge={badge}
            className="ml-auto inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gold px-1.25 text-[11px] font-bold text-navy side-closed:absolute side-closed:top-0.5 side-closed:right-0.5 side-closed:ml-0"
          />
        </Link>
      </li>
    );
  };

  return (
    // Emplacement fixe de 64 px : le contenu ne bouge pas quand la sidebar s'ouvre.
    <div className="sticky top-0 z-40 hidden h-dvh w-16 flex-none lg:block">
      <nav
        aria-label={text.space}
        data-side=""
        className="absolute inset-y-0 left-0 flex w-16 flex-col gap-1 overflow-x-hidden overflow-y-auto border-r border-shell-line bg-app-bg px-2.5 pb-3.5 transition-[width,box-shadow] duration-300 ease-cali hover:w-62 hover:px-3 hover:shadow-sidebar-open has-focus-visible:w-62 has-focus-visible:px-3 has-focus-visible:shadow-sidebar-open"
      >
        <Link
          href="/"
          aria-label={text.publicSite}
          className={cn(
            "mb-3 flex h-16 flex-none items-center px-1.5 side-closed:justify-center side-closed:px-0",
            focusRing,
          )}
        >
          <Image
            src="/images/brand/sceau-cali.png"
            alt={text.sealAlt}
            width={42}
            height={42}
            sizes="48px"
            preload
            className="size-10.5 flex-none rounded-full object-contain"
          />
        </Link>

        <ul className="flex flex-col gap-1">{main.map(renderItem)}</ul>

        {record.length > 0 ? (
          <>
            <span aria-hidden="true" className="mx-1 my-2.5 h-px flex-none bg-shell-line" />
            <span className="px-3 pt-0.5 pb-1.5 text-[13px] font-semibold whitespace-nowrap text-shell-muted side-closed:sr-only">
              {text.myRecord}
            </span>
            <ul className="flex flex-col gap-1">{record.map(renderItem)}</ul>
          </>
        ) : null}

        <div className="mt-auto flex flex-col gap-1 border-t border-shell-line pt-2.5">
          {profile ? (
            <ProfileCard
              href={itemPath(nav, profile)}
              label={labels[profile.key]?.label ?? profile.key}
              name={user.name}
              initials={user.initials}
              subtitle={user.subtitle}
              active={current?.key === profile.key}
            />
          ) : null}
          <LogoutButton locale={data.locale} label={text.logout} />
        </div>
      </nav>
    </div>
  );
}
