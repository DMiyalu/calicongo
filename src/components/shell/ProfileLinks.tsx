import { ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { itemPath, NAVIGATION } from "@/config/navigation";
import { shellCard } from "@/components/ui/shell-styles";
import { Link } from "@/i18n/navigation";
import type { SpaceRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { NavIcon } from "./NavIcon";
import { focusRing } from "./types";

/**
 * Rubriques sans onglet mobile, ouvertes depuis Profile (`mobile: "profile"` dans
 * src/config/navigation.ts, ex. Certificats). Sur ordinateur, la sidebar les affiche déjà.
 */
export async function ProfileLinks({ role }: { role: SpaceRole }) {
  const nav = NAVIGATION[role];
  const items = nav.items.filter((item) => item.mobile === "profile");
  if (items.length === 0) return null;
  const t = await getTranslations("shell");
  return (
    <nav aria-label={t("nav.myRecord")} className="lg:hidden">
      <ul className={cn(shellCard, "divide-y divide-shell-line overflow-hidden")}>
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={itemPath(nav, item)}
              className={cn(
                focusRing,
                "flex min-h-13 items-center gap-3 px-4 text-sm font-semibold text-navy",
              )}
            >
              <NavIcon name={item.icon} className="flex-none text-shell-muted" />
              <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
              <ChevronRight aria-hidden="true" className="size-4 flex-none text-shell-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
