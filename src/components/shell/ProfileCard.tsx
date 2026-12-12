import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ChevronIcon, NavIcon } from "./NavIcon";
import { ActiveBar, sideItem } from "./SideItem";
import { focusRing } from "./types";

/** Ligne profil en bas de la sidebar : avatar rond, nom et sous-titre fournis par le profil. */
export function ProfileCard({
  href,
  label,
  name,
  initials,
  subtitle,
  active,
  open,
}: {
  href: string;
  /** Libellé de la rubrique (« Profile »). */
  label: string;
  name: string;
  initials: string | null;
  subtitle: string;
  active: boolean;
  open: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      title={open ? undefined : `${label} · ${name}`}
      className={cn(sideItem, "h-13 px-2", active && "bg-nav-active", focusRing)}
    >
      <ActiveBar active={active} />
      <span
        aria-hidden="true"
        className="inline-flex size-8.5 flex-none items-center justify-center rounded-full bg-avatar-bg font-heading text-[13px] font-bold text-glory"
      >
        {initials ?? <NavIcon name="profile" size={18} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col side-closed:sr-only">
        <span className="sr-only">{label} : </span>
        <span className="truncate text-sm font-semibold text-navy">{name}</span>
        <span className="truncate text-xs text-shell-muted">{subtitle}</span>
      </span>
      <ChevronIcon
        direction="right"
        size={15}
        className="flex-none text-shell-muted side-closed:hidden"
      />
    </Link>
  );
}
