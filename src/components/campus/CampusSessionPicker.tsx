"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ArrowLink } from "@/components/ArrowLink";
import type { Campus } from "@/content/campuses";
import { cn } from "@/lib/utils";
import { CampusSessions } from "./CampusSessions";

type CampusCard = Pick<Campus, "id" | "slug" | "name" | "region" | "address">;

/**
 * Cartes « Où suivre ce programme » (CALI Classic) : un clic rend la carte
 * active et affiche ses sessions 2027, les lignes dorées se redessinant pour
 * confirmer le changement. « Visiter le campus » reste un lien vers sa page.
 */
export function CampusSessionPicker({ campuses }: { campuses: CampusCard[] }) {
  const tcs = useTranslations("campusSection");
  const [selected, setSelected] = useState(campuses[0]?.slug);
  // Incrémenté à chaque clic (même sur la carte déjà active) : rejoue l'animation.
  const [round, setRound] = useState(0);

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {campuses.map((c) => {
          const active = c.slug === selected;
          return (
            <li key={c.id}>
              <div
                className={cn(
                  "group/card u-trigger relative flex h-full flex-col gap-1 rounded-tile border bg-white p-5 transition-[border-color] duration-300 hover:border-gold",
                  active ? "border-gold" : "border-line",
                )}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  aria-controls="campus-sessions"
                  onClick={() => {
                    setSelected(c.slug);
                    setRound((r) => r + 1);
                  }}
                  className="absolute inset-0 cursor-pointer rounded-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  <span className="sr-only">{c.name}</span>
                </button>
                <span className="text-caption font-semibold tracking-eyebrow text-bronze uppercase">
                  {c.region}
                </span>
                <span className="font-heading text-2xl font-extrabold text-ink">{c.name}</span>
                <span className="mb-3 text-sm text-muted">{c.address}</span>
                <ArrowLink href={`/campus/${c.slug}`} className="relative z-10 mt-auto text-base">
                  {tcs("visit")}
                </ArrowLink>
              </div>
            </li>
          );
        })}
      </ul>
      {selected && (
        <div className="mt-8">
          <CampusSessions key={round} campusSlug={selected} animate={round > 0} />
        </div>
      )}
    </>
  );
}
