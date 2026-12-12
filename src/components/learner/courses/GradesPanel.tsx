import { getLocale, getTranslations } from "next-intl/server";
import { shellCard } from "@/components/ui/shell-styles";
import { StatusCell } from "@/components/ui/Status";
import { formatScore, formatShortDate } from "@/lib/learner-courses";
import { cn } from "@/lib/utils";
import type { AssessmentKey, CourseView } from "@/server/learner/course-types";
import { ReportCards } from "./ReportCards";

const ORDER: AssessmentKey[] = ["quiz1", "quiz2", "presentation", "final"];

/**
 * Onglet « Notes et bulletin » : les 4 évaluations et la moyenne (tableau sur
 * ordinateur, carte-liste sur mobile), puis les bulletins.
 */
export async function GradesPanel({ view }: { view: CourseView }) {
  const t = await getTranslations("grades");
  const locale = await getLocale();

  const rows = [...view.detail.assessments]
    .sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key))
    .map((a) => {
      const published = a.published && a.score !== null;
      return {
        key: a.key,
        name: t(a.key),
        when:
          a.published && a.date
            ? t("when", { n: a.week, date: formatShortDate(a.date, locale) })
            : t("weekShort", { n: a.week }),
        published,
        score: published && a.score !== null ? formatScore(a.score, locale, 100) : "",
        rawScore: a.score,
        letter: view.assessmentLetters[a.key] ?? "",
      };
    });
  const average = view.average;
  const averageLabel = average?.final ? t("finalAverage") : t("provisionalAverage");

  const th = "h-9.5 border-b border-shell-line px-2.5 text-[13px] font-medium text-shell-muted";
  const cell = "h-11 border-r border-b border-shell-line px-2.5 text-center whitespace-nowrap";

  return (
    <div className="flex flex-col gap-6.5">
      <div className={cn(shellCard, "hidden overflow-hidden lg:flex")}>
        <span aria-hidden="true" className="w-1.5 flex-none bg-gold" />
        <div className="min-w-0 flex-1 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th scope="col" className={cn(th, "border-r pl-3.5 text-left")}>
                  {t("col.assessment")}
                </th>
                {[t("col.when"), t("col.score"), t("col.letter")].map((label) => (
                  <th key={label} scope="col" className={cn(th, "border-r text-center")}>
                    {label}
                  </th>
                ))}
                <th scope="col" className={cn(th, "w-32.5 text-center")}>
                  {t("col.status")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="transition-colors duration-200 hover:bg-row-hover">
                  <th scope="row" className={cn(cell, "pl-3.5 text-left font-medium text-navy")}>
                    {row.name}
                  </th>
                  <td className={cell}>{row.when}</td>
                  <td className={cell}>{row.score}</td>
                  <td className={cell}>{row.letter}</td>
                  <StatusCell tone={row.published ? "weekDone" : "weekUpcoming"}>
                    {row.published ? t("published") : t("upcoming")}
                  </StatusCell>
                </tr>
              ))}
              <tr className="font-bold text-navy [&>td]:border-b-0">
                <th scope="row" className={cn(cell, "border-b-0 pl-3.5 text-left")}>
                  {averageLabel}
                </th>
                <td className={cell} />
                <td className={cell}>{average ? formatScore(average.score, locale, 100) : "—"}</td>
                <td className={cell}>{average?.letter ?? "—"}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <ul className={cn(shellCard, "flex flex-col divide-y divide-shell-line px-4 lg:hidden")}>
        {rows.map((row) => (
          <li key={row.key} className="flex items-center justify-between gap-3 py-3">
            <span className="flex min-w-0 flex-col">
              <b className="text-[15px] text-navy">{row.name}</b>
              <span className="text-xs text-shell-muted">{row.when}</span>
            </span>
            {row.published && row.rawScore !== null ? (
              <b className="font-heading text-[17px] text-navy">
                {t("scoreLetter", { score: row.rawScore, letter: row.letter })}
              </b>
            ) : (
              <span className="text-[13px] text-shell-muted">{t("upcoming")}</span>
            )}
          </li>
        ))}
      </ul>

      <ReportCards view={view} />
    </div>
  );
}
