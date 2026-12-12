"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { activeItem, itemPath, type NavItem } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { LogoutButton } from "./LogoutButton";
import { NavIcon } from "./NavIcon";
import { ProfileCard } from "./ProfileCard";
import { ActiveBar, sideItem } from "./SideItem";
import { SidebarToggle } from "./SidebarToggle";
import type { SideState } from "./sidebar-state";
import { badgeText, focusRing, type ShellData } from "./types";

const WIDE = "(min-width: 80rem)";

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** 248 px ouverte, 64 px repliée (icônes seules). */
const width: Record<SideState, string> = {
  open: "w-62",
  closed: "w-16",
  auto: "w-16 xl:w-62",
};

/**
 * Sidebar plate (ordinateur), séparée du contenu par une ligne verticale du haut jusqu'en
 * bas de l'écran ; la flèche de repli est posée sur la ligne. Lit uniquement la
 * configuration du profil.
 */
export function Sidebar({ data }: { data: ShellData }) {
  const { nav, labels, badges, user, text } = data;
  const pathname = usePathname();
  const [side, setSide] = useState<SideState>(data.side);
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
  const open = side === "auto" ? wide : side === "open";
  const current = activeItem(nav, pathname);
  const main = nav.items.filter((item) => item.group === "main");
  const record = nav.items.filter((item) => item.group === "record");
  const profile = nav.items.find((item) => item.group === "profile");

  const renderItem = (item: NavItem) => {
    const active = current?.key === item.key;
    const label = labels[item.key]?.label ?? item.key;
    const badge = badges[item.key];
    const shown = badge ? badgeText(badge.count) : null;
    return (
      <li key={item.key}>
        <Link
          href={itemPath(nav, item)}
          aria-current={active ? "page" : undefined}
          title={open ? undefined : label}
          className={cn(
            sideItem,
            active ? "bg-nav-active font-semibold text-navy" : "text-shell-ink",
            focusRing,
          )}
        >
          <ActiveBar active={active} />
          <NavIcon name={item.icon} className="flex-none" />
          <span className="flex-1 truncate side-closed:sr-only">{label}</span>
          {badge && shown ? (
            <span className="ml-auto inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gold px-1.25 text-[11px] font-bold text-navy side-closed:absolute side-closed:top-0.5 side-closed:right-0.5 side-closed:ml-0">
              <span aria-hidden="true">{shown}</span>
              <span className="sr-only">{badge.label}</span>
            </span>
          ) : null}
        </Link>
      </li>
    );
  };

  return (
    <div
      data-side={side}
      className={cn(
        "sticky top-0 z-40 hidden h-dvh flex-none border-r border-shell-line bg-app-bg transition-[width] duration-300 ease-cali lg:block",
        width[side],
      )}
    >
      <SidebarToggle
        open={open}
        onChange={setSide}
        collapseLabel={text.collapse}
        expandLabel={text.expand}
      />
      <nav
        aria-label={text.space}
        className="flex h-full flex-col gap-1 overflow-x-hidden overflow-y-auto px-3 pb-3.5 side-closed:px-2.5"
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
              open={open}
            />
          ) : null}
          <LogoutButton locale={data.locale} label={text.logout} open={open} />
        </div>
      </nav>
    </div>
  );
}
