"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { campuses } from "@/content/campuses";
import { site } from "@/content/site";
import { programHref } from "@/content/programs";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { CloseIcon, MenuIcon, SocialIcon, UserIcon } from "./icons";
import { CampusMegaMenu } from "./CampusMegaMenu";
import { UnderlineLink } from "./UnderlineLink";

const SCROLL_THRESHOLD = 40;

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
const getScrolled = () => window.scrollY > SCROLL_THRESHOLD;
const getServerScrolled = () => false;

/**
 * Header style TASOK : transparent sur la photo du hero, puis fixe sur fond
 * `navy` après 40px de scroll (padding réduit, logo 36 → 26px, ligne
 * utilitaire masquée, transitions de 0,4 s).
 */
export function SiteHeader() {
  const t = useTranslations("header");
  const tc = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  const scrolled = useSyncExternalStore(subscribe, getScrolled, getServerScrolled);
  const [menuOpen, setMenuOpen] = useState(false);

  const nav = [
    { key: "classic", href: programHref("classic") },
    { key: "power", href: programHref("power") },
    { key: "toefl", href: programHref("toefl") },
    { key: "campus", href: "/#campus" },
  ] as const;

  const isActive = (href: string) =>
    href === "/#campus" ? pathname.startsWith("/campus") : pathname === href;

  const phone = site.phones[0];

  const languageSwitch = (
    <span className="flex items-center gap-1.5" aria-label={t("language")} role="group">
      {routing.locales.map((l, i) => (
        <span key={l} className="flex items-center gap-1.5">
          {i > 0 && (
            <span aria-hidden className="opacity-50">
              /
            </span>
          )}
          {l === locale ? (
            <b className="text-white" aria-current="true">
              {l.toUpperCase()}
            </b>
          ) : (
            <Link
              href={pathname}
              locale={l}
              lang={l}
              aria-label={t("switchTo", { language: t(`languages.${l}`) })}
              className="u-grow [--u-h:1px]"
            >
              {l.toUpperCase()}
            </Link>
          )}
        </span>
      ))}
    </span>
  );

  return (
    <header
      data-scrolled={scrolled}
      className={cn(
        "fixed inset-x-0 top-0 z-20 transition-[background-color,box-shadow] duration-400",
        scrolled ? "bg-navy/97 shadow-header" : "bg-linear-to-b from-black/55 to-transparent",
      )}
    >
      {/* Ligne utilitaire : téléphone, réseaux sociaux, FR / EN */}
      <div
        className={cn(
          "overflow-hidden transition-[max-height,opacity] duration-400",
          scrolled ? "max-h-0 opacity-0" : "max-h-10 opacity-100",
        )}
        aria-hidden={scrolled || undefined}
        inert={scrolled || undefined}
      >
        <div className="container-cali flex items-center justify-end gap-[22px] pt-2.5 text-caption text-white/75">
          <a href={`tel:${phone.tel}`} className="u-grow [--u-h:1px]">
            {phone.display}
          </a>
          <span
            className="hidden items-center gap-3.5 sm:flex"
            aria-label={t("socials")}
            role="group"
          >
            {site.socials.map((s) => (
              <a
                key={s.id}
                href={s.href}
                aria-label={s.label}
                className="inline-flex text-footer-link transition-[color,transform] duration-300 hover:-translate-y-0.5 hover:text-gold-light"
              >
                <SocialIcon id={s.id} size={s.id === "youtube" ? 17 : 15} />
              </a>
            ))}
          </span>
          {languageSwitch}
        </div>
      </div>

      <div
        className={cn(
          "container-cali flex items-center justify-between gap-x-10 gap-y-3.5 transition-[padding] duration-400",
          scrolled ? "py-3" : "pt-[18px] pb-[22px]",
        )}
      >
        <Link href="/" className="flex shrink-0" aria-label={tc("logoHomeAlt")}>
          <Image
            src="/images/brand/logo-cali-blanc.png"
            alt={tc("logoAlt")}
            width={552}
            height={66}
            preload
            loading="eager"
            sizes="300px"
            className={cn(
              "w-auto transition-[height] duration-400",
              scrolled ? "h-[26px]" : "h-7 md:h-9",
            )}
          />
        </Link>

        <nav aria-label={t("mainNav")} className="hidden flex-1 justify-end lg:flex">
          <ul className="flex flex-wrap gap-x-[34px] gap-y-2 text-base font-semibold">
            {nav.map((item) => {
              const link = (expanded?: boolean) => (
                <UnderlineLink
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  aria-haspopup={expanded === undefined ? undefined : "true"}
                  aria-expanded={expanded}
                  aria-controls={expanded === undefined ? undefined : "campus-mega-menu"}
                  className={isActive(item.href) ? "text-gold-light" : "text-white"}
                >
                  {t(`nav.${item.key}`)}
                </UnderlineLink>
              );
              return item.key === "campus" ? (
                <CampusMegaMenu key={item.key} renderTrigger={(open) => link(open)} />
              ) : (
                <li key={item.key}>{link()}</li>
              );
            })}
          </ul>
        </nav>

        <Link
          href="/connexion"
          className="hidden items-center gap-2 rounded-full border-[1.5px] border-white/70 px-5 py-[11px] text-small font-semibold text-white transition-colors duration-300 hover:bg-white hover:text-navy lg:inline-flex"
        >
          <UserIcon />
          {t("signIn")}
        </Link>

        {/* Mobile : menu dans un sheet */}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            className="inline-flex size-11 items-center justify-center rounded-full text-white lg:hidden"
            aria-label={t("openMenu")}
          >
            <MenuIcon />
          </SheetTrigger>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="w-[86%] gap-0 border-white/10 bg-navy p-6 text-white"
          >
            <div className="mb-8 flex items-center justify-between">
              <SheetTitle className="font-heading text-xl font-bold text-white">
                {t("menuTitle")}
              </SheetTitle>
              <SheetClose
                className="inline-flex size-11 items-center justify-center rounded-full bg-white/10"
                aria-label={t("closeMenu")}
              >
                <CloseIcon />
              </SheetClose>
            </div>
            <nav aria-label={t("mainNav")}>
              <ul className="flex flex-col gap-5 font-heading text-2xl font-bold">
                {nav.map((item) => (
                  <li key={item.key}>
                    <UnderlineLink
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={isActive(item.href) ? "text-gold-light" : "text-white"}
                    >
                      {t(`nav.${item.key}`)}
                    </UnderlineLink>
                    {item.key === "campus" && (
                      <ul className="mt-3 flex flex-col gap-2.5 border-l border-white/15 pl-4 font-sans text-base font-semibold">
                        {campuses.map((c) => (
                          <li key={c.id}>
                            <UnderlineLink
                              href={`/campus/${c.slug}`}
                              onClick={() => setMenuOpen(false)}
                              aria-current={pathname === `/campus/${c.slug}` ? "page" : undefined}
                              className={
                                pathname === `/campus/${c.slug}`
                                  ? "text-gold-light"
                                  : "text-white/80"
                              }
                            >
                              {c.name}
                            </UnderlineLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
            <Link
              href="/connexion"
              onClick={() => setMenuOpen(false)}
              className="mt-10 inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-white/70 px-5 py-3 font-semibold text-white transition-colors duration-300 hover:bg-white hover:text-navy"
            >
              <UserIcon />
              {t("signIn")}
            </Link>
            <div className="mt-auto flex flex-col gap-4 border-t border-white/10 pt-6 text-sm text-white/75">
              <a href={`tel:${phone.tel}`}>{phone.display}</a>
              <span className="flex gap-4" aria-label={t("socials")} role="group">
                {site.socials.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    aria-label={s.label}
                    className="inline-flex text-footer-link hover:text-gold-light"
                  >
                    <SocialIcon id={s.id} size={20} />
                  </a>
                ))}
              </span>
              {languageSwitch}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
