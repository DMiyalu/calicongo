"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** Rend `signup` sur /creer-un-compte, sinon `login` (le layout est partagé). */
export function ByMode({ login, signup }: { login: ReactNode; signup: ReactNode }) {
  return useSelectedLayoutSegment() === "creer-un-compte" ? signup : login;
}

/** FR / EN : la langue courante en gras, l'autre en lien vers la même page. */
export function LangSwitch({ variant }: { variant: "light" | "dark" }) {
  const t = useTranslations("header");
  const locale = useLocale();
  const pathname = usePathname();
  const light = variant === "light";
  return (
    <span
      role="group"
      aria-label={t("language")}
      className={cn(
        "flex items-center",
        light ? "text-[13px] text-white/80" : "gap-1 text-sm text-muted",
      )}
    >
      {routing.locales.map((l, i) => (
        <span key={l} className={cn("flex items-center", !light && "gap-1")}>
          {i > 0 && (
            <span aria-hidden className={cn(!light && "opacity-50")}>
              /
            </span>
          )}
          {l === locale ? (
            <b aria-current="true" className={light ? "text-white" : "text-navy"}>
              {l.toUpperCase()}
            </b>
          ) : (
            <Link
              href={pathname}
              locale={l}
              lang={l}
              aria-label={t("switchTo", { language: t(`languages.${l}`) })}
              className="u-trigger inline-flex min-h-11 items-center"
            >
              <span className="u-grow [--u-h:1px]">{l.toUpperCase()}</span>
            </Link>
          )}
        </span>
      ))}
    </span>
  );
}
