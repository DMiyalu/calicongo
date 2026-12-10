import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { ProgramCard } from "@/components/ProgramCard";
import { programs } from "@/content/programs";
import { isLocale, routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const l = await rootLocale();
  const t = await getTranslations("meta");
  const tp = await getTranslations("programPage");
  return pageMetadata({
    locale: isLocale(l) ? l : routing.defaultLocale,
    path: "/programmes",
    title: t("programsTitle"),
    description: tp("allIntro"),
  });
}

/** Tous les programmes (cible de « Voir tous les programmes »). */
export default async function ProgramsPage() {
  const t = await getTranslations("programPage");
  return (
    <main id="contenu" className="bg-mist">
      <div className="bg-navy text-white">
        <div className="container-cali flex flex-wrap items-end justify-between gap-x-20 gap-y-6 pt-40 pb-16 md:pt-48">
          <h1 className="flex-[1_1_560px] text-section font-extrabold">{t("allTitle")}</h1>
          <p className="flex-[1_1_380px] text-lg leading-[1.6] text-white/72 md:text-xl">
            {t("allIntro")}
          </p>
        </div>
      </div>
      <div className="container-cali py-16 md:py-24">
        <ul className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {programs.map((program) => (
            <li key={program.id}>
              <ProgramCard program={program} />
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
