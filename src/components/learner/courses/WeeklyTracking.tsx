import { getLocale, getTranslations } from "next-intl/server";
import { shellCard } from "@/components/ui/shell-styles";
import { StatusCell, StatusPill, type StatusTone } from "@/components/ui/Status";
import {
  dayInitial,
  formatDayRange,
  formatScheduleDays,
  formatScore,
  formatSessionDay,
} from "@/lib/learner-courses";
import { cn } from "@/lib/utils";
import type { CourseView, WeekStatus } from "@/server/learner/course-types";
import { AttendanceLegend, AttendanceSquare } from "./Attendance";
import { WeekCardsExpander } from "./WeekCardsExpander";

const weekTone: Record<WeekStatus, StatusTone> = {
  done: "weekDone",
  current: "weekCurrent",
  upcoming: "weekUpcoming",
};

/** Semaines affichées avant le bouton « Voir les semaines 7 à 10 » (mobile). */
const MOBILE_VISIBLE_WEEKS = 6;

/**
 * Onglet « Suivi hebdomadaire » : légende, tableau de type monday (ordinateur) ou une
 * carte par semaine (mobile), avec la présence par séance, la participation, les
 * devoirs et le statut de la semaine.
 */
export async function WeeklyTracking({ view }: { view: CourseView }) {
  const t = await getTranslations("courses");
  const ta = await getTranslations("attendance");
  const tw = await getTranslations("week");
  const locale = await getLocale();

  const weeks = view.weeks.map((week) => {
    // « — » pour la semaine en cours sans note, rien pour les semaines à venir.
    const score = (value: number | null, blank: string) =>
      value !== null ? formatScore(value, locale) : week.status === "upcoming" ? blank : "—";
    return {
      number: week.number,
      title: t("week", { n: week.number }),
      dates: formatDayRange(week.start, week.end, locale),
      finalExam: week.finalExam === true,
      status: week.status,
      statusLabel: tw(week.status),
      participation: score(week.participation, ""),
      homework: score(week.homework, ""),
      participationMobile: score(week.participation, "—"),
      homeworkMobile: score(week.homework, "—"),
      sessions: week.sessions.map((s) => ({
        key: s.date,
        state: s.attendance,
        initial: dayInitial(s.date, locale),
        label: t("dayLabel", {
          day: formatSessionDay(s.date, locale),
          state: ta(s.attendance).toLocaleLowerCase(locale),
        }),
      })),
    };
  });

  const squares = (week: (typeof weeks)[number]) => (
    <span className="inline-flex items-center gap-1.5">
      {week.sessions.map((s) => (
        <AttendanceSquare key={s.key} state={s.state} initial={s.initial} label={s.label} />
      ))}
    </span>
  );

  const columns = [
    t("col.dates"),
    t("col.attendance", { days: formatScheduleDays(view.detail.schedule.days, locale) }),
    t("col.participation"),
    t("col.homework"),
  ];
  const th = "h-9.5 border-b border-shell-line px-2.5 text-[13px] font-medium text-shell-muted";
  const cell = "h-11 border-r border-b border-shell-line px-2.5 text-center whitespace-nowrap";

  const card = (week: (typeof weeks)[number]) => (
    <li key={week.number} className={cn(shellCard, "flex flex-col gap-2.5 py-3 pr-3.5 pl-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <b className="text-[15px] text-navy">{week.title}</b>
          <span className="text-[13px] text-shell-muted">{week.dates}</span>
        </div>
        <StatusPill tone={weekTone[week.status]}>{week.statusLabel}</StatusPill>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-2">
          {squares(week)}
          {week.finalExam ? (
            <span className="text-xs text-shell-muted">{t("finalExamMark")}</span>
          ) : null}
        </span>
        <span className="text-[13px] text-shell-muted">
          {t("participationShort")} <b className="text-shell-ink">{week.participationMobile}</b>
          {" · "}
          {t("homeworkShort")} <b className="text-shell-ink">{week.homeworkMobile}</b>
        </span>
      </div>
    </li>
  );

  const hidden = weeks.slice(MOBILE_VISIBLE_WEEKS);
  const firstHidden = hidden[0];
  const lastHidden = hidden[hidden.length - 1];

  return (
    <div className="flex flex-col gap-3">
      <AttendanceLegend
        label={t("legend")}
        items={(["present", "late", "absent", "upcoming"] as const).map((state) => ({
          state,
          label: ta(state),
        }))}
      />

      <div className={cn(shellCard, "hidden overflow-hidden lg:flex")}>
        <span aria-hidden="true" className="w-1.5 flex-none bg-glory" />
        <div className="min-w-0 flex-1 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th scope="col" className={cn(th, "border-r pl-3.5 text-left")}>
                  {t("col.week")}
                </th>
                {columns.map((label) => (
                  <th key={label} scope="col" className={cn(th, "border-r text-center")}>
                    {label}
                  </th>
                ))}
                <th scope="col" className={cn(th, "text-center")}>
                  {t("col.status")}
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr:last-child>td]:border-b-0">
              {weeks.map((week) => (
                <tr key={week.number} className="transition-colors duration-200 hover:bg-row-hover">
                  <th scope="row" className={cn(cell, "pl-3.5 text-left font-medium text-navy")}>
                    {week.title}
                  </th>
                  <td className={cell}>{week.dates}</td>
                  <td className={cell}>
                    <span className="inline-flex items-center gap-3">
                      {squares(week)}
                      {week.finalExam ? (
                        <span className="text-[13px] text-shell-muted">{t("finalExamMark")}</span>
                      ) : null}
                    </span>
                  </td>
                  <td className={cell}>{week.participation}</td>
                  <td className={cell}>{week.homework}</td>
                  <StatusCell tone={weekTone[week.status]}>{week.statusLabel}</StatusCell>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="lg:hidden">
        <WeekCardsExpander
          first={weeks.slice(0, MOBILE_VISIBLE_WEEKS).map(card)}
          rest={hidden.map(card)}
          moreLabel={
            firstHidden && lastHidden
              ? t("showMoreWeeks", { from: firstHidden.number, to: lastHidden.number })
              : null
          }
        />
      </div>
    </div>
  );
}
