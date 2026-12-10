import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { getFormatter, getTranslations } from "next-intl/server";
import { ArrowLink } from "@/components/ArrowLink";
import { CampusProgramCard } from "@/components/campus/CampusProgramCard";
import { CampusTabs } from "@/components/campus/CampusTabs";
import { PhoneIcon, PinIcon } from "@/components/icons";
import { JsonLd } from "@/components/JsonLd";
import { campuses, getCampus, type Campus } from "@/content/campuses";
import { programHref, programs } from "@/content/programs";
import { classicSessions2027, classicSlotHours, powerEnglishSlots } from "@/content/sessions";
import { site } from "@/content/site";
import { Link } from "@/i18n/navigation";
import { isLocale, routing } from "@/i18n/routing";
import { formatHour, isoToDate } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return campuses.map((c) => ({ slug: c.slug }));
}

async function currentLocale() {
  const l = await rootLocale();
  return isLocale(l) ? l : routing.defaultLocale;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/campus/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const campus = getCampus(slug);
  if (!campus) return {};
  const t = await getTranslations("meta");
  return pageMetadata({
    locale: await currentLocale(),
    path: `/campus/${slug}`,
    title: t("campusTitle", { name: campus.name, city: campus.city }),
    description: t("campusDescription", { name: campus.name, city: campus.city }),
    image: campus.heroImage,
  });
}

/** Lien « Itinéraire » : coordonnées GPS si connues, sinon recherche par adresse. */
function directionsUrl(campus: Campus) {
  const query = campus.geo
    ? `${campus.geo.lat},${campus.geo.lng}`
    : `CALI ${campus.address}, ${campus.city}, RD Congo`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

const buttonBase =
  "inline-flex items-center justify-center rounded-field px-6 py-[15px] font-semibold transition-colors duration-300";

export default async function CampusPage({ params }: PageProps<"/[locale]/campus/[slug]">) {
  const { slug } = await params;
  const campus = getCampus(slug);
  if (!campus) notFound();

  const locale = await currentLocale();
  const t = await getTranslations("campusPage");
  const tc = await getTranslations("common");
  const tp = await getTranslations("programs");
  const format = await getFormatter();
  const { name, city } = campus;
  const classic = programs.find((p) => p.id === "classic")!;
  const power = programs.find((p) => p.id === "power")!;
  const powerLogo = power.logo!;
  const galleryAlts = t.raw("galleryAlts") as string[];
  const dayMonth = (iso: string) =>
    format.dateTime(isoToDate(iso), { day: "numeric", month: "long" });

  const place = {
    "@context": "https://schema.org",
    "@type": "Place",
    name: `CALI ${name}`,
    description: t(`items.${campus.id}.intro`),
    url: `${site.url}/${locale}/campus/${campus.slug}`,
    telephone: campus.phone.tel,
    address: {
      "@type": "PostalAddress",
      streetAddress: campus.address,
      addressLocality: city,
      addressCountry: "CD",
    },
    ...(campus.geo && {
      geo: { "@type": "GeoCoordinates", latitude: campus.geo.lat, longitude: campus.geo.lng },
    }),
    containedInPlace: { "@type": "City", name: city },
  };

  return (
    <>
      <JsonLd data={place} />
      <section className="relative h-[min(620px,80svh)] min-h-[440px] overflow-hidden bg-black">
        <Image
          src={campus.heroImage}
          alt={t("heroAlt", { name })}
          fill
          preload
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          className="object-cover"
        />
        <span aria-hidden className="absolute inset-0 veil-campus-hero" />
        <div className="absolute inset-x-0 bottom-10 md:bottom-14">
          <div className="container-cali text-white">
            <p className="mb-2 animate-rise text-caption font-semibold tracking-eyebrow text-gold-light uppercase md:text-small">
              {t("eyebrow", { city })}
            </p>
            <h1 className="animate-rise-late text-campus-hero font-extrabold">
              {name}
              <span className="text-gold">.</span>
            </h1>
          </div>
        </div>
      </section>

      <main id="contenu" className="bg-cream text-ink-soft">
        <div className="container-cali pt-10">
          <nav aria-label={tc("breadcrumb")} className="mb-5 text-caption text-dim">
            <ol className="flex flex-wrap gap-1.5">
              <li>
                <Link href="/" className="underline underline-offset-2 hover:text-navy">
                  {tc("home")}
                </Link>
                <span aria-hidden> /</span>
              </li>
              <li>
                <Link href="/#campus" className="underline underline-offset-2 hover:text-navy">
                  {tc("ourCampuses")}
                </Link>
                <span aria-hidden> /</span>
              </li>
              <li aria-current="page">
                <b className="text-ink-soft">{name}</b>
              </li>
            </ol>
          </nav>

          <CampusTabs current={campus.slug} label={t("tabsLabel")} />

          {/* Présentation du campus */}
          <section
            aria-labelledby="campus-intro"
            className="flex flex-wrap items-stretch gap-6 rounded-panel bg-sand p-4"
          >
            <div className="flex flex-[1_1_420px] flex-col justify-center gap-[18px] px-2 py-6 md:px-6 md:py-8">
              <span className="self-start rounded-full bg-navy px-3 py-1.5 text-xs font-bold text-white">
                {t("eyebrow", { city })}
              </span>
              <h2 id="campus-intro" className="text-page-title font-extrabold text-navy">
                {t.rich("learnAt", {
                  name,
                  accent: (chunks) => <span className="text-bronze">{chunks}</span>,
                })}
              </h2>
              <p className="text-link leading-[1.6] text-body">{t(`items.${campus.id}.intro`)}</p>
              <div className="flex flex-col gap-2.5 text-small">
                <span className="flex items-start gap-2.5">
                  <PinIcon className="mt-0.5 flex-none text-bronze" />
                  <span>
                    <b>{campus.address}</b>
                    <br />
                    <span className="text-dim">{t(`items.${campus.id}.landmark`)}</span>
                  </span>
                </span>
                <a
                  href={`tel:${campus.phone.tel}`}
                  className="flex items-center gap-2.5 hover:text-navy"
                >
                  <PhoneIcon className="flex-none text-bronze" />
                  <b>{campus.phone.display}</b>
                </a>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-3">
                <Link
                  href={`/inscription?campus=${campus.slug}`}
                  className={cn(buttonBase, "bg-navy text-white hover:bg-glory")}
                >
                  {t("register", { name })}
                </Link>
                <a
                  href={directionsUrl(campus)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonBase, "bg-white text-navy hover:bg-navy hover:text-white")}
                >
                  {t("directions")}
                </a>
              </div>
            </div>
            <div className="group/zoom relative min-h-[300px] flex-[1_1_520px] overflow-hidden rounded-block md:min-h-[420px]">
              <Image
                src={campus.heroImage}
                alt={t("facadeAlt", { name })}
                fill
                sizes="(max-width: 1100px) 100vw, 600px"
                className="object-cover transition-transform duration-800 group-hover/zoom:scale-106"
              />
              <span className="absolute bottom-4 left-4 rounded-lg bg-white/92 px-3 py-1.5 text-xs font-semibold text-ink-soft">
                {t("facadeNote")}
              </span>
            </div>
          </section>

          {/* Programmes du campus */}
          <section aria-labelledby="campus-programs" className="pt-16 pb-6 md:pt-20">
            <h2 id="campus-programs" className="mb-2 text-title font-extrabold text-navy">
              {t("programsTitle", { name })}
            </h2>
            <p className="mb-8 text-body">{t("programsIntro")}</p>
            <div className="flex flex-col gap-5">
              <CampusProgramCard
                image={classic.image}
                imageAlt={t("classicAlt")}
                heading={
                  <h3 className="mr-2 text-card-title font-extrabold text-navy">
                    {tp("items.classic.name")}
                  </h3>
                }
                badges={t.raw("classicBadges") as string[]}
                tone="sand"
                text={t("classicText")}
                slots={
                  <ul
                    aria-label={t("slotsLabel")}
                    className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2"
                  >
                    {classicSlotHours.map((h) => (
                      <li
                        key={h}
                        className="rounded-field border border-sand-line bg-cream px-2 py-3 text-center text-sm font-semibold"
                      >
                        {formatHour(h, 0, locale)}
                      </li>
                    ))}
                  </ul>
                }
                href={programHref("classic")}
                linkLabel={
                  <>
                    {t("discover")}
                    <span className="sr-only"> : {tp("items.classic.name")}</span>
                  </>
                }
              />
              {campus.hasPowerEnglish && (
                <CampusProgramCard
                  image={power.image}
                  imageAlt={t("powerAlt")}
                  heading={
                    <h3 className="mr-2">
                      {/* Logo blanc : uniquement sur fond sombre (PROMPT.md) */}
                      <span className="inline-flex rounded-lg bg-navy px-3 py-2">
                        <Image
                          src={powerLogo.src}
                          alt={tp("items.power.name")}
                          width={powerLogo.width}
                          height={powerLogo.height}
                          sizes="140px"
                          className="h-5 w-auto"
                        />
                      </span>
                    </h3>
                  }
                  badges={t.raw("powerBadges") as string[]}
                  tone="sky"
                  text={t("powerText")}
                  slots={
                    <ul className="flex flex-wrap gap-2">
                      {powerEnglishSlots.map((s) => (
                        <li
                          key={s}
                          className="rounded-field border border-sky-line bg-sky-soft px-4 py-3 text-sm font-semibold"
                        >
                          {t(`powerSlots.${s}`)}
                        </li>
                      ))}
                    </ul>
                  }
                  href={programHref("power")}
                  linkLabel={
                    <>
                      {t("discover")}
                      <span className="sr-only"> : {tp("items.power.name")}</span>
                    </>
                  }
                />
              )}
            </div>
          </section>

          {/* Sessions 2027 */}
          <section aria-labelledby="campus-sessions" className="py-14">
            <div className="rounded-3xl bg-navy p-6 text-white md:p-10">
              <h2 id="campus-sessions" className="mb-6 text-title-sm font-extrabold">
                {t("sessionsTitle")}
              </h2>
              <ul className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
                {classicSessions2027.map((s, i) => (
                  <li
                    key={s.start}
                    className={cn(
                      "border-t-[3px] pt-3.5",
                      i % 2 === 0 ? "border-gold" : "border-gold-light",
                    )}
                  >
                    <b className="block font-heading text-xl">{dayMonth(s.start)}</b>
                    <span className="text-sm text-white/75">
                      {t("sessionUntil", { date: dayMonth(s.end) })}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
                <span className="text-white/85">
                  {t.rich("testPrompt", {
                    price: (chunks) => <b className="text-gold-light">{chunks}</b>,
                  })}
                </span>
                <ArrowLink
                  href={`/inscription?programme=levelTest&campus=${campus.slug}`}
                  variant="light"
                >
                  {t("testCta")}
                </ArrowLink>
              </div>
            </div>
          </section>

          {/* Galerie */}
          <section aria-labelledby="campus-gallery" className="pt-6 pb-20">
            <h2 id="campus-gallery" className="mb-6 text-title font-extrabold text-navy">
              {t("galleryTitle")}
            </h2>
            <div className="grid auto-rows-[140px] grid-cols-2 gap-3.5 md:auto-rows-[200px] md:grid-cols-4">
              {(
                [
                  ["/images/photos/students.jpg", "col-span-2 row-span-2"],
                  ["/images/campus/grads2.jpg", ""],
                  ["/images/campus/kids.jpg", ""],
                  ["/images/campus/celebration.jpg", "col-span-2"],
                ] as const
              ).map(([src, span], i) => (
                <div
                  key={src}
                  className={cn("group/zoom relative overflow-hidden rounded-[18px]", span)}
                >
                  <Image
                    src={src}
                    alt={galleryAlts[i]}
                    fill
                    sizes={
                      span ? "(max-width: 768px) 100vw, 640px" : "(max-width: 768px) 50vw, 320px"
                    }
                    className="object-cover transition-transform duration-800 group-hover/zoom:scale-106"
                  />
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-dim">{t("galleryNote")}</p>
          </section>

          {/* Carte et accueil */}
          <section aria-label={t("frontDesk")} className="flex flex-wrap gap-6 pb-24">
            <div className="flex min-h-[320px] flex-[2_1_480px] items-center justify-center rounded-block bg-sand-line p-6 text-center font-semibold text-dim">
              {t("mapPlaceholder")}
            </div>
            <div className="flex flex-[1_1_320px] flex-col gap-4 rounded-block border border-sand-line bg-white p-7">
              <h3 className="text-xl font-bold text-navy">{t("frontDesk")}</h3>
              <p className="leading-[1.6]">
                <b>{campus.address}</b>
                <br />
                <span className="text-dim">{t(`items.${campus.id}.landmark`)}</span>
              </p>
              <p className="leading-[1.6]">
                <span className="text-dim">{t("phone")}</span>
                <br />
                <a href={`tel:${campus.phone.tel}`} className="font-bold hover:text-navy">
                  {campus.phone.display}
                </a>
              </p>
              <p className="leading-[1.6]">
                <span className="text-dim">{t("hours")}</span>
                <br />
                <b>{t("hoursValue")}</b>
              </p>
              <a
                href={site.whatsapp.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonBase, "mt-auto bg-whatsapp text-white hover:brightness-90")}
              >
                {t("whatsapp")}
              </a>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
