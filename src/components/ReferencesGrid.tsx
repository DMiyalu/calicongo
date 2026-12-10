import Image from "next/image";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

function Tile({ children }: { children: ReactNode }) {
  return (
    <li className="flex h-32 flex-col items-center justify-center gap-2.5 rounded-tile border border-white/14 px-[18px] text-center transition-[border-color,background-color,transform] duration-300 hover:-translate-y-[3px] hover:border-gold hover:bg-white/7">
      {children}
    </li>
  );
}

/** Références (ambassade, ETS, éditeurs, universités) sur fond sombre. */
export async function ReferencesGrid() {
  const t = await getTranslations("references");
  return (
    <section className="bg-navy text-white" aria-labelledby="references-title">
      <div className="container-cali pb-20 md:pb-24">
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 border-t border-white/12 pt-12">
          <h2 id="references-title" className="text-2xl font-bold tracking-[-0.01em] md:text-3xl">
            {t("title")}
          </h2>
          <p className="text-small text-white/60">{t("subtitle")}</p>
        </div>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Tile>
            <Image
              src="/images/brand/ambassade-blanc.png"
              alt={t("embassyAlt")}
              width={422}
              height={56}
              sizes="260px"
              className="h-auto max-h-[34px] w-auto max-w-full object-contain"
            />
          </Tile>
          <Tile>
            <Image
              src="/images/brand/ets-toefl-gre-blanc.png"
              alt={t("etsAlt")}
              width={294}
              height={159}
              sizes="90px"
              className="h-[46px] w-auto"
            />
            <span className="text-xs text-white/55">{t("etsCaption")}</span>
          </Tile>
          <Tile>
            <Image
              src="/images/brand/powerenglish-logo.png"
              alt={t("powerAlt")}
              width={600}
              height={105}
              sizes="180px"
              className="h-auto max-h-[30px] w-auto max-w-full"
            />
          </Tile>
          <Tile>
            <span className="font-heading text-small font-extrabold tracking-[0.08em]">
              NATIONAL GEOGRAPHIC
            </span>
            <span className="-mt-2 text-xs tracking-[0.3em] text-white/70">LEARNING</span>
          </Tile>
          <Tile>
            <span className="font-heading text-link font-extrabold tracking-[0.02em]">
              Arizona State
            </span>
            <span className="-mt-2 text-xs tracking-[0.26em] text-white/70">UNIVERSITY</span>
          </Tile>
          <Tile>
            <span className="font-heading text-3xl font-extrabold tracking-[-0.02em]">
              ed<span className="text-gold-light">X</span>
            </span>
            <span className="-mt-1.5 text-xs text-white/55">{t("edxCaption")}</span>
          </Tile>
        </ul>
      </div>
    </section>
  );
}
