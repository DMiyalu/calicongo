import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import type { Program } from "@/content/programs";
import { isoToDate } from "@/lib/dates";
import { ArrowLink } from "./ArrowLink";

/**
 * Carte programme (inspirée de Kadea Executive et de Harvard) : image et
 * étiquette, marque et catégorie, titre, description, 3 points, méta, date.
 */
export async function ProgramCard({ program }: { program: Program }) {
  const t = await getTranslations("programs");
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

  return (
    <article className="group/lift relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-[transform,box-shadow] duration-350 hover:-translate-y-1.5 hover:shadow-card-hover">
      <div className="relative h-[220px] overflow-hidden md:h-[250px]">
        <Image
          src={program.image}
          alt={t(`items.${k}.alt`)}
          fill
          sizes="(max-width: 768px) 85vw, (max-width: 1024px) 46vw, 420px"
          className="object-cover transition-transform duration-800 group-hover/lift:scale-106"
          style={{ objectPosition: program.imagePosition }}
        />
        <span className="absolute bottom-[18px] left-[18px] rounded-xl bg-white px-4 py-[9px] text-sm font-semibold text-ink shadow-tag">
          {t(`items.${k}.tag`)}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-6 pt-7 pb-[30px] md:px-[30px]">
        <div className="mb-[18px] flex min-h-[30px] items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-bold tracking-[0.04em] text-white">
            {program.logo ? (
              <Image
                src={program.logo.src}
                alt=""
                width={program.logo.width}
                height={program.logo.height}
                sizes="90px"
                className="h-[15px] w-auto"
              />
            ) : (
              program.brand
            )}
          </span>
          <span className="text-sm text-muted">{t(`items.${k}.cat`)}</span>
        </div>
        <h3 className="mb-3 text-3xl leading-[1.12] font-extrabold tracking-tight-heading text-ink">
          {name}
        </h3>
        <p className="mb-[18px] text-link leading-[1.55] text-body">{t(`items.${k}.desc`)}</p>
        <ul className="mb-[22px] flex list-disc flex-col gap-[7px] pl-5 text-base text-ink-soft">
          {points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="mt-auto flex justify-between gap-3 border-t border-line py-4 text-small">
          <b>{t(`items.${k}.meta`)}</b>
          <span className="text-right text-muted">{t(`items.${k}.mode`)}</span>
        </div>
        <div className="border-t border-line pt-4 pb-[22px]">
          <b className="block font-heading text-date text-glory">{date}</b>
          <span className="text-sm text-muted">{t(`items.${k}.dateLabel`)}</span>
        </div>
        <ArrowLink href={`/programmes/${program.slug}`}>
          {t("discover")}
          <span className="sr-only"> : {name}</span>
        </ArrowLink>
      </div>
    </article>
  );
}
