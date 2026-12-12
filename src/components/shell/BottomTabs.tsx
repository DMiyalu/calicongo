"use client";

import { activeItem, itemPath } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { NavIcon } from "./NavIcon";
import { badgeText, focusRing, type ShellData } from "./types";

/** Barre d'onglets blanche pleine largeur (mobile). Lit la même configuration que la sidebar. */
export function BottomTabs({ data }: { data: ShellData }) {
  const { nav, labels, badges, text } = data;
  const pathname = usePathname();
  const current = activeItem(nav, pathname);
  // Une rubrique sans onglet mais ouverte depuis Profile (ex. Certificats) active Profile.
  const activeKey =
    current?.mobile === "profile"
      ? nav.items.find((item) => item.group === "profile")?.key
      : current?.key;
  const tabs = nav.items.filter((item) => item.mobile === "tab");

  return (
    <nav
      aria-label={text.space}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-shell-line bg-app-bg pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {tabs.map((item) => {
        const active = activeKey === item.key;
        const label = labels[item.key];
        const badge = badges[item.key];
        const shown = badge ? badgeText(badge.count) : null;
        return (
          <Link
            key={item.key}
            href={itemPath(nav, item)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-15 min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-1 text-[11px]",
              active ? "font-bold text-navy" : "font-medium text-shell-muted",
              focusRing,
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-0 h-0.75 w-6.5 rounded-b-[3px] bg-gold transition-opacity duration-200",
                active ? "opacity-100" : "opacity-0",
              )}
            />
            <NavIcon name={item.icon} size={22} />
            <span className="max-w-full truncate">{label?.short ?? item.key}</span>
            {badge && shown ? (
              <span className="absolute top-1.5 left-1/2 ml-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gold px-1.25 text-[10px] font-bold text-navy">
                <span aria-hidden="true">{shown}</span>
                <span className="sr-only">{badge.label}</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
