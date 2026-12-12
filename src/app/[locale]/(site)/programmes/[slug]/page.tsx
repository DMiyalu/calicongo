import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { locale as rootLocale } from "next/root-params";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getFormatter, getMessages, getTranslations } from "next-intl/server";
import { ArrowLink } from "@/components/ArrowLink";
import { CampusSessionPicker } from "@/components/campus/CampusSessionPicker";
import { JsonLd } from "@/components/JsonLd";
import { campuses } from "@/content/campuses";
import { getProgram, programs } from "@/content/programs";
import { site } from "@/content/site";
import { Link } from "@/i18n/navigation";
import { isLocale, routing } from "@/i18n/routing";
import { isoToDate } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return programs.map((p) => ({ slug: p.slug }));
}

async function currentLocale() {
  const l = await rootLocale();
  return isLocale(l) ? l : routing.defaultLocale;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/programmes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const program = getProgram(slug);
  if (!program) return {};
  const t = await getTranslations("programs");
  const tm = await getTranslations("meta");
  return pageMetadata({
    locale: await currentLocale(),
    path: `/programmes/${slug}`,
    title: tm("programTitle", { name: t(`items.${program.id}.name`) }),
    description: t(`items.${program.id}.desc`),
    image: program.image,
  });
}

/** Textes du sélecteur de campus (composant client) : uniquement les clés utiles. */
async function sessionPickerMessages() {
  const { campusPage, campusSection } = (await getMessages()) as {
    campusPage: Record<string, unknown>;
    campusSection: Record<string, unknown>;
  };
  const { sessionsTitle, sessionUntil, testPrompt, testCta } = campusPage;
  return {
    campusPage: { sessionsTitle, sessionUntil, testPrompt, testCta },
    campusSection: { visit: campusSection.visit },
  } as AbstractIntlMessages;
}

/**
 * Gabarit simple de page programme (cible des « Découvrir le programme »).
 * Le slug (donnée d'URL) est lu sous <Suspense> : la coquille de la route reste
 * partagée entre tous les liens programme (navigations instantanées).
 */
export default function ProgramPage({ params }: PageProps<"/[locale]/programmes/[slug]">) {
  return (
    <Suspense fallback={<ProgramSkeleton />}>
      <ProgramContent params={params} />
    </Suspense>
  );
}

/** Squelette aux dimensions du hero et du fond de page (pas de saut de mise en page). */
function ProgramSkeleton() {
  return (
    <>
      <div className="h-[min(560px,75svh)] min-h-[420px] bg-black" />
      <div className="min-h-[60svh] bg-mist" />
    </>
  );
}

async function ProgramContent({
  params,
}: Pick<PageProps<"/[locale]/programmes/[slug]">, "params">) {
  const { slug } = await params;
  const program = getProgram(slug);
  if (!program) notFound();

  const locale = await currentLocale();
  const t = await getTranslations("programs");
  const tp = await getTranslations("programPage");
  const tc = await getTranslations("common");
  const tcs = await getTranslations("campusSection");
  const format = await getFormatter();
  const k = program.id;
  const name = t(`items.${k}.name`);
  const points = t.raw(`items.${k}.points`) as string[];
  const date = program.nextDate
    ? format.dateTime(isoToDate(program.nextDate), {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : t(`items.${k}.date`);
  const programCampuses = campuses.filter((c) => program.campusIds.includes(c.id));

  const course = {
    "@context": "https://schema.org",
    "@type": "Course",
    name,
    description: t(`items.${k}.desc`),
    url: `${site.url}/${locale}/programmes/${program.slug}`,
    provider: { "@type": "EducationalOrganization", name: site.name, url: site.url },
  };

  return (
    <>
      <JsonLd data={course} />
      <section className="relative h-[min(560px,75svh)] min-h-[420px] overflow-hidden bg-black">
        <Image
          src={program.image}
          alt={t(`items.${k}.alt`)}
          fill
          preload
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: program.imagePosition }}
        />
        <span aria-hidden className="absolute inset-0 veil-campus-hero" />
        <div className="absolute inset-x-0 bottom-10 md:bottom-14">
          <div className="container-cali text-white">
            <p className="mb-2 animate-rise text-caption font-semibold tracking-eyebrow text-gold-light uppercase md:text-small">
              {tp("eyebrow", { cat: t(`items.${k}.cat`) })}
            </p>
            <h1 className="animate-rise-late text-section font-extrabold">
              {name}
              <span className="text-gold">.</span>
            </h1>
          </div>
        </div>
      </section>

      <main id="contenu" className="bg-mist">
        <div className="container-cali py-16 md:py-24">
          <nav aria-label={tc("breadcrumb")} className="mb-8 text-caption text-dim">
            <ol className="flex flex-wrap gap-1.5">
              <li>
                <Link href="/" className="underline underline-offset-2 hover:text-navy">
                  {tc("home")}
                </Link>
                <span aria-hidden> /</span>
              </li>
              <li>
                <Link href="/programmes" className="underline underline-offset-2 hover:text-navy">
                  {tc("programmes")}
                </Link>
                <span aria-hidden> /</span>
              </li>
              <li aria-current="page">
                <b className="text-ink-soft">{name}</b>
              </li>
            </ol>
          </nav>

          <div className="flex flex-wrap gap-x-20 gap-y-12">
            <section aria-labelledby="overview" className="flex-[1_1_560px]">
              <h2 id="overview" className="mb-6 text-title font-extrabold text-ink">
                {tp("overview")}
              </h2>
              <p className="mb-6 text-lg leading-[1.6] text-slate md:text-xl">
                {t(`items.${k}.desc`)}
              </p>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-link text-ink-soft">
                {points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </section>

            <aside className="flex flex-[1_1_320px] flex-col gap-0 self-start rounded-card border border-line bg-white p-7">
              <dl>
                <div className="border-b border-line pb-4">
                  <dt className="text-sm text-muted">{tp("rhythm")}</dt>
                  <dd className="font-bold">{t(`items.${k}.meta`)}</dd>
                </div>
                <div className="border-b border-line py-4">
                  <dt className="text-sm text-muted">{tp("mode")}</dt>
                  <dd className="font-bold">{t(`items.${k}.mode`)}</dd>
                </div>
                <div className="py-4">
                  <dt className="text-sm text-muted">{t(`items.${k}.dateLabel`)}</dt>
                  <dd className="font-heading text-date font-bold text-glory">{date}</dd>
                </div>
              </dl>
              <div className="mt-2 flex flex-col gap-4">
                {program.registration && (
                  <ArrowLink href={`/inscription/cours?programme=${program.registration}`}>
                    {tp("register")}
                  </ArrowLink>
                )}
                <ArrowLink href="/inscription/cours?programme=levelTest">{tp("test")}</ArrowLink>
              </div>
            </aside>
          </div>

          {programCampuses.length > 0 && (
            <section aria-labelledby="where" className="mt-20">
              <h2 id="where" className="mb-2 text-title font-extrabold text-ink">
                {tp("campusesTitle")}
              </h2>
              <p className="mb-8 text-slate">{tp("campusesIntro")}</p>
              {program.id === "classic" ? (
                <NextIntlClientProvider messages={await sessionPickerMessages()}>
                  <CampusSessionPicker
                    campuses={programCampuses.map(({ id, slug, name, region, address }) => ({
                      id,
                      slug,
                      name,
                      region,
                      address,
                    }))}
                  />
                </NextIntlClientProvider>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {programCampuses.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/campus/${c.slug}`}
                        className="group/card u-trigger flex h-full flex-col gap-1 rounded-tile border border-line bg-white p-5 transition-[border-color] duration-300 hover:border-gold"
                      >
                        <span className="text-caption font-semibold tracking-eyebrow text-bronze uppercase">
                          {c.region}
                        </span>
                        <span className="font-heading text-2xl font-extrabold text-ink">
                          {c.name}
                        </span>
                        <span className="mb-3 text-sm text-muted">{c.address}</span>
                        <ArrowLink className="mt-auto text-base">{tcs("visit")}</ArrowLink>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
