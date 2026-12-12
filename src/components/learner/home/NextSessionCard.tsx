import { getLocale, getTranslations } from "next-intl/server";
import { buttonOutline, shellCard } from "@/components/ui/shell-styles";
import { DateTile } from "@/components/ui/DateTile";
import { Link } from "@/i18n/navigation";
import { dateTile, formatLongDay, formatTimeRange, placeLine } from "@/lib/learner-home";
import { cn } from "@/lib/utils";
import type { NextSession } from "@/server/learner/types";

/**
 * « Ma prochaine séance » : tuile de date, heures de début et de fin (fuseau du campus),
 * puis programme, classe, campus et salle. Sur mobile : 2 lignes, grille de 2 × 2.
 */
export async function NextSessionCard({ session }: { session: NextSession | null }) {
  const t = await getTranslations("home");
  const locale = await getLocale();

  if (!session) {
    return (
      <div className={cn(shellCard, "flex flex-wrap items-center justify-between gap-3 p-4")}>
        <div className="flex flex-col gap-0.5">
          <b className="text-[15px] text-navy">{t("next.none")}</b>
          <span className="text-sm text-shell-muted">{t("next.noneText")}</span>
        </div>
        <Link href="/programmes" className={buttonOutline}>
          {t("next.seePrograms")}
        </Link>
      </div>
    );
  }

  const tz = session.timeZone;
  const tile = dateTile(session.start, locale, tz);
  const longDay = formatLongDay(session.start, locale, tz);
  const details = [
    { label: t("col.program"), value: session.program },
    {
      label: t("col.class"),
      value: t("classLevel", {
        classCode: session.classCode,
        room: session.classRoom ?? "none",
        level: session.level,
      }),
    },
    { label: t("col.campus"), value: placeLine(session.place, t("online")) },
    // La salle de la classe est déjà dans « Classe » : seule une salle différente s'affiche.
    ...(session.room && session.room !== session.classRoom
      ? [{ label: t("col.room"), value: session.room }]
      : []),
  ];

  return (
    <div
      className={cn(shellCard, "flex flex-col gap-3.5 p-4 lg:flex-row lg:items-center lg:gap-0")}
    >
      <div className="flex min-w-0 items-center gap-4 lg:flex-1 lg:gap-0">
        <DateTile {...tile} />
        <div className="flex min-w-0 flex-col gap-0.5 lg:pr-6 lg:pl-4.5">
          <b className="font-heading text-[22px] tracking-[-0.01em] text-shell-ink lg:text-[26px]">
            {formatTimeRange(session.start, session.end, locale, tz)}
          </b>
          {/* La tuile est décorative : la date complète est lue ici. */}
          <span className="text-sm text-shell-muted">{longDay}</span>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-shell-line pt-3.5 lg:flex lg:border-t-0 lg:pt-0">
        {details.map((item) => (
          <div
            key={item.label}
            className="flex min-w-0 flex-col gap-0.75 lg:border-l lg:border-shell-line lg:px-5.5 lg:last:pr-2"
          >
            <dt className="text-xs text-shell-muted">{item.label}</dt>
            <dd className="text-sm font-bold text-shell-ink lg:whitespace-nowrap">{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
