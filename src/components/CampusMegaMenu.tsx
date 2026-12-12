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
    <li
      ref={rootRef}
      onMouseEnter={show}
      onMouseLeave={scheduleClose}
      onFocus={show}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) close();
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
          "absolute inset-x-0 top-full border-t border-white/10 bg-navy/97 shadow-header transition-[opacity,translate,visibility] duration-300 ease-(--ease-cali)",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0",
        )}
      >
        <div className="container-cali py-8">
          <ul className="grid grid-cols-5 gap-5">
            {campuses.map((c) => {
              const current = pathname === `/campus/${c.slug}`;
              return (
                <li key={c.id}>
                  <Link
                    href={`/campus/${c.slug}`}
                    onClick={close}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "group/zoom flex h-full flex-col gap-1 rounded-tile border p-3 transition-[border-color] duration-300 hover:border-gold focus-visible:border-gold",
                      current ? "border-gold" : "border-white/10",
                    )}
                  >
                    <span className="relative mb-2 block h-24 overflow-hidden rounded-lg">
                      <Image
                        src={c.cardImage}
                        alt=""
                        fill
                        sizes="240px"
                        className="object-cover transition-transform duration-800 group-hover/zoom:scale-106"
                        style={{ objectPosition: c.cardPosition }}
                      />
                    </span>
                    <span className="text-caption font-semibold tracking-eyebrow text-gold-light uppercase">
                      {c.region}
                    </span>
                    <span
                      className={cn(
                        "font-heading text-lg font-bold",
                        current ? "text-gold-light" : "text-white",
                      )}
                    >
                      {c.name}
                    </span>
                    <span className="text-xs font-normal text-white/65">{c.address}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex justify-end">
            <ArrowLink href="/#campus" variant="light" className="text-base">
              {t("allCampuses")}
            </ArrowLink>
          </div>
        </div>
      </div>
    </li>
  );
}
