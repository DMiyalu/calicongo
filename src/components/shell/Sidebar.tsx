"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { activeItem, itemPath, type NavItem } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { LogoutButton } from "./LogoutButton";
import { NavIcon } from "./NavIcon";
import { ProfileCard } from "./ProfileCard";
import { SidebarToggle } from "./SidebarToggle";
import type { SideState } from "./sidebar-state";
import { badgeText, focusRing, type ShellData } from "./types";

const WIDE = "(min-width: 80rem)";

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const width: Record<SideState, string> = {
  open: "w-70",
  closed: "w-23",
  auto: "w-23 xl:w-70",
};

/** Sidebar en carte repliable (ordinateur). Lit uniquement la configuration du profil. */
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
            "group/nv relative flex h-12.5 w-full items-center gap-3.5 rounded-[14px] px-3.5 text-[15px] transition-colors duration-250 hover:bg-shell-hover hover:text-navy side-closed:justify-center",
            active ? "bg-gold-tint font-bold text-navy" : "font-medium text-ink-2",
            focusRing,
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-2.75 bottom-2.75 -left-4 w-1 rounded-r-[4px] bg-gold transition-opacity duration-300",
              active ? "opacity-100" : "opacity-0",
            )}
          />
          <span className="inline-flex flex-none transition-transform duration-300 ease-cali group-hover/nv:translate-x-0.5">
            <NavIcon name={item.icon} size={22} />
          </span>
          <span className="flex-1 truncate side-closed:sr-only">{label}</span>
          {badge && shown ? (
            <span className="ml-auto inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-gold px-1.75 text-xs font-extrabold text-navy side-closed:absolute side-closed:top-1.25 side-closed:right-2.5 side-closed:ml-0">
              <span aria-hidden="true">{shown}</span>
              <span className="sr-only">{badge.label}</span>
            </span>
          ) : null}
        </Link>
      </li>
    );
  };

  return (
    <nav
      aria-label={text.space}
      data-side={side}
      className={cn(
        "sticky top-4 hidden h-[calc(100dvh-2rem)] flex-none flex-col gap-5.5 overflow-x-hidden overflow-y-auto rounded-sidebar border border-shell-line bg-surface px-4 pt-5 pb-4 shadow-sidebar transition-[width] duration-350 ease-cali lg:flex",
        width[side],
      )}
    >
      <div className="flex items-center gap-2.5 side-closed:flex-col">
        <Link
          href="/"
          aria-label={text.publicSite}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-3 rounded-full px-1 text-navy side-closed:flex-none",
            focusRing,
          )}
        >
          <Image
            src="/images/brand/sceau-cali.png"
            alt={text.sealAlt}
            width={52}
            height={52}
            sizes="56px"
            preload
            className="size-13 flex-none rounded-full object-contain"
          />
          <span className="flex flex-col leading-[1.2] whitespace-nowrap side-closed:hidden">
            <b className="font-heading text-lg font-bold tracking-[-0.01em]">{text.brand}</b>
            <span className="text-xs text-shell-muted">{text.space}</span>
          </span>
        </Link>
        <SidebarToggle
          open={open}
          onChange={setSide}
          collapseLabel={text.collapse}
          expandLabel={text.expand}
        />
      </div>

      <div aria-hidden="true" className="mx-1 h-px flex-none bg-shell-divider" />

      <ul className="flex flex-col gap-1">{main.map(renderItem)}</ul>

      {record.length > 0 ? (
        <div className="flex flex-col gap-1">
          <span className="px-3.5 pb-1.5 text-xs font-semibold tracking-[.02em] whitespace-nowrap text-label side-closed:sr-only">
            {text.myRecord}
          </span>
          <span
            aria-hidden="true"
            className="mx-2 mb-2 hidden h-px bg-shell-divider side-closed:block"
          />
          <ul className="flex flex-col gap-1">{record.map(renderItem)}</ul>
        </div>
      ) : null}

      <div className="mt-auto flex flex-col gap-2.5">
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
  );
}
