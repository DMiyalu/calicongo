import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ChevronIcon, NavIcon } from "./NavIcon";
import { focusRing } from "./types";

/** Carte profil en bas de la sidebar : avatar, nom et sous-titre fournis par le profil. */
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
      className={cn(
        "relative flex items-center gap-3 rounded-[20px] border border-shell-card-line p-2.5 text-left text-navy transition-colors duration-250 hover:border-shell-card-line-hover side-closed:justify-center",
        active ? "bg-gold-tint" : "bg-surface",
        focusRing,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-11 flex-none items-center justify-center rounded-full bg-avatar-bg font-heading text-[15px] font-bold text-glory"
      >
        {initials ?? <NavIcon name="profile" size={22} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col side-closed:sr-only">
        <span className="sr-only">{label} : </span>
        <span className="truncate text-sm font-bold">{name}</span>
        <span className="truncate text-xs text-shell-muted">{subtitle}</span>
      </span>
      <ChevronIcon right className="flex-none text-label side-closed:hidden" />
    </Link>
  );
}
