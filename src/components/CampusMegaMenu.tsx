"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { campuses } from "@/content/campuses";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ArrowLink } from "./ArrowLink";

/** Délai avant fermeture : laisse le temps de descendre du lien au panneau. */
const CLOSE_DELAY_MS = 160;

/**
 * Entrée « Campus » du header desktop : au survol ou au focus clavier, un
 * panneau pleine largeur liste les 5 campus. Le `<li>` n'est pas positionné :
 * le panneau s'ancre sur le header (fixe) et en prend toute la largeur.
 */
export function CampusMegaMenu({
  renderTrigger,
}: {
  /** Lien « Campus » ; reçoit l'état ouvert pour `aria-expanded`. */
  renderTrigger: (expanded: boolean) => ReactNode;
}) {
  const t = useTranslations("header");
  const pathname = usePathname();
  // Ouvert « pour » une page : changer de page referme le panneau.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const rootRef = useRef<HTMLLIElement>(null);

  const cancelClose = () => clearTimeout(closeTimer.current);
  const show = () => {
    cancelClose();
    setOpenOn(pathname);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpenOn(null), CLOSE_DELAY_MS);
  };
  const close = () => {
    cancelClose();
    setOpenOn(null);
  };

  useEffect(() => cancelClose, []);

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- gestion déléguée (survol/focus/Échap) du menu ; les déclencheurs internes sont des boutons/liens
    <li
      ref={rootRef}
      onMouseEnter={show}
      onMouseLeave={scheduleClose}
      onFocus={show}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget)) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          close();
          rootRef.current?.querySelector<HTMLElement>("a")?.focus();
        }
      }}
    >
      {renderTrigger(open)}

      <div
        id="campus-mega-menu"
        inert={!open || undefined}
        className={cn(
          // pt-3 : écart avec le menu principal ; zone transparente mais survolable (pas de fermeture en la traversant)
          "absolute inset-x-0 top-full pt-3 transition-[opacity,translate,visibility] duration-300 ease-(--ease-cali)",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0",
        )}
      >
        {/* Une seule bande horizontale : les 5 campus puis « Tous nos campus » */}
        <div className="container-cali">
          <div className="flex items-center gap-4 rounded-tile border border-white/10 bg-navy/97 p-4 shadow-header">
            <ul className="flex flex-1 gap-3">
              {campuses.map((c) => {
                const current = pathname === `/campus/${c.slug}`;
                return (
                  <li key={c.id} className="min-w-0 flex-1">
                    <Link
                      href={`/campus/${c.slug}`}
                      onClick={close}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "group/zoom flex items-center gap-3 rounded-tile border p-2.5 transition-[border-color] duration-300 hover:border-gold focus-visible:border-gold",
                        current ? "border-gold" : "border-white/10",
                      )}
                    >
                      <span className="relative size-12 flex-none overflow-hidden rounded-lg">
                        <Image
                          src={c.cardImage}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover transition-transform duration-800 group-hover/zoom:scale-106"
                          style={{ objectPosition: c.cardPosition }}
                        />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span
                          className={cn(
                            "truncate font-heading text-base font-bold",
                            current ? "text-gold-light" : "text-white",
                          )}
                        >
                          {c.name}
                        </span>
                        <span className="truncate text-caption font-semibold tracking-eyebrow text-gold-light/80 uppercase">
                          {c.region}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <ArrowLink href="/#campus" variant="light" className="flex-none text-base">
              {t("allCampuses")}
            </ArrowLink>
          </div>
        </div>
      </div>
    </li>
  );
}
