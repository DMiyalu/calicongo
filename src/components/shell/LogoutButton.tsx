import type { Locale } from "@/i18n/routing";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { NavIcon } from "./NavIcon";
import { focusRing } from "./types";

/** « Se déconnecter » : invalide la session puis redirige vers la connexion. */
export function LogoutButton({
  locale,
  label,
  open,
}: {
  locale: Locale;
  label: string;
  open: boolean;
}) {
  return (
    <form action={signOut.bind(null, locale)}>
      <button
        type="submit"
        title={open ? undefined : label}
        className={cn(
          "flex h-12 w-full items-center gap-3 rounded-tile bg-shell-danger-bg px-3.5 text-[15px] font-semibold text-shell-danger transition-colors duration-250 hover:bg-shell-danger-hover side-closed:justify-center",
          focusRing,
        )}
      >
        <NavIcon name="logout" size={20} strokeWidth={1.8} className="flex-none" />
        <span className="side-closed:sr-only">{label}</span>
      </button>
    </form>
  );
}
