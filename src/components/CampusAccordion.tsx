import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { campuses } from "@/content/campuses";
import { Link } from "@/i18n/navigation";
import { ArrowLink } from "./ArrowLink";
import { SectionHeader } from "./SectionHeader";

/**
 * 5 cartes photo hautes (inspirées des cartes « Our stellar alums » de
 * Harvard). Au survol, la carte s'élargit (flex-grow 1 → 2,2) et « Visiter le
 * campus » apparaît. Sur mobile, les cartes s'empilent.
 */
export async function CampusAccordion() {
  const t = await getTranslations("campusSection");
  return (
    <section id="campus" className="bg-navy text-white" aria-labelledby="campus-title">
      <div className="container-cali py-20 md:pt-[120px] md:pb-[110px]">
        <SectionHeader id="campus-title" title={t("title")} tone="dark">
          <p>{t("intro")}</p>
        </SectionHeader>
        <ul className="flex flex-col gap-4 lg:h-[600px] lg:flex-row">
          {campuses.map((c) => (
            <li
              key={c.id}
              className="h-80 transition-[flex-grow] duration-600 ease-cali lg:h-auto lg:min-w-0 lg:flex-1 lg:basis-0 lg:focus-within:grow-[2.2] lg:hover:grow-[2.2]"
            >
              <Link
                href={`/campus/${c.slug}`}
                className="group/card u-trigger relative block h-full overflow-hidden bg-navy-soft text-white"
              >
                <Image
                  src={c.cardImage}
                  alt={t("imageAlt", { name: c.name })}
                  fill
                  sizes="(max-width: 1024px) 100vw, 440px"
                  className="object-cover transition-transform duration-1000 group-hover/card:scale-105"
                  style={{ objectPosition: c.cardPosition }}
                />
                <span aria-hidden className="absolute inset-0 veil-card" />
                <span className="absolute right-6 bottom-[30px] left-7 flex flex-col gap-3.5">
                  <span className="text-caption font-semibold tracking-eyebrow text-gold-light uppercase">
                    {c.region}
                  </span>
                  <span className="font-heading text-campus-name font-extrabold tracking-tight-heading lg:text-campus-name-fluid">
                    {c.name}
                  </span>
                  <ArrowLink
                    variant="light"
                    textClassName="whitespace-nowrap transition-[opacity,transform] delay-100 duration-400 lg:translate-y-2 lg:opacity-0 lg:group-hover/card:translate-y-0 lg:group-hover/card:opacity-100 lg:group-focus-visible/card:translate-y-0 lg:group-focus-visible/card:opacity-100"
                  >
                    {t("visit")}
                  </ArrowLink>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-caption text-white/50">{t("provisionalNote")}</p>
      </div>
    </section>
  );
}
