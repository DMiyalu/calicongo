import type { Locale } from "@/i18n/routing";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { NavIcon } from "./NavIcon";
import { sideItem } from "./SideItem";
import { focusRing } from "./types";

/** « Se déconnecter », sur sa propre ligne : invalide la session puis redirige vers la connexion. */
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
        className={cn(sideItem, "text-shell-danger", focusRing)}
      >
        <NavIcon name="logout" className="flex-none" />
        <span className="side-closed:sr-only">{label}</span>
      </button>
    </form>
  );
}
