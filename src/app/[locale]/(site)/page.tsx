import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { ArrowLink } from "@/components/ArrowLink";
import { CampusAccordion } from "@/components/CampusAccordion";
import { Hero } from "@/components/Hero";
import { JsonLd } from "@/components/JsonLd";
import { LevelTestBlock } from "@/components/LevelTestBlock";
import { ProgramCard } from "@/components/ProgramCard";
import { ProgramCarousel } from "@/components/ProgramCarousel";
import { ReferencesGrid } from "@/components/ReferencesGrid";
import { SchoolsMarquee } from "@/components/SchoolsMarquee";
import { SectionHeader } from "@/components/SectionHeader";
import { campuses } from "@/content/campuses";
import { programs } from "@/content/programs";
import { site } from "@/content/site";
import { isLocale, routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";

async function currentLocale() {
  const l = await rootLocale();
  return isLocale(l) ? l : routing.defaultLocale;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return pageMetadata({
    locale: await currentLocale(),
    title: t("homeTitle"),
    description: t("homeDescription"),
  });
}

export default async function HomePage() {
  const locale = await currentLocale();
  const t = await getTranslations("programs");
  const tm = await getTranslations("meta");

  const organization = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: site.name,
    alternateName: site.shortName,
    url: `${site.url}/${locale}`,
    logo: `${site.url}/images/brand/logo-cali-horizontal.png`,
    description: tm("homeDescription"),
    foundingDate: String(site.foundingYear),
    email: site.email,
    telephone: site.phones.map((p) => p.tel),
    parentOrganization: { "@type": "Organization", name: "Accel Academies of Congo asbl" },
    location: campuses.map((c) => ({
      "@type": "Place",
      name: `CALI ${c.name}`,
      address: {
        "@type": "PostalAddress",
        streetAddress: c.address,
        addressLocality: c.city,
        addressCountry: "CD",
      },
    })),
  };

  return (
    <main id="contenu">
      <JsonLd data={organization} />
      <Hero />
      <ReferencesGrid />

      <section id="programmes" className="bg-mist" aria-labelledby="programs-title">
        <div className="container-cali py-20 md:pt-[120px] md:pb-[110px]">
          <SectionHeader id="programs-title" title={t("title")}>
            <p>{t("intro")}</p>
          </SectionHeader>
          <ProgramCarousel
            labels={{
              region: t("carouselLabel"),
              roledescription: t("roledescription"),
              prev: t("prev"),
              next: t("next"),
              slide: programs.map((_, i) =>
                t("slideLabel", { index: i + 1, total: programs.length }),
              ),
            }}
            aside={<ArrowLink href="/programmes">{t("seeAll")}</ArrowLink>}
          >
            {programs.map((program) => (
              <ProgramCard key={program.id} program={program} />
            ))}
          </ProgramCarousel>
        </div>
      </section>

      <LevelTestBlock />
      <CampusAccordion />
      <SchoolsMarquee />
    </main>
  );
}
