import { getLocale, getTranslations } from "next-intl/server";
import { shellCard } from "@/components/ui/shell-styles";
import { formatPercent, formatScore } from "@/lib/learner-courses";
import { cn } from "@/lib/utils";
import type { CourseView } from "@/server/learner/course-types";

/** Les 4 indicateurs : 4 colonnes sur ordinateur, 2 × 2 sur mobile. Inconnu : « — ». */
export async function CourseKpis({ view }: { view: CourseView }) {
  const t = await getTranslations("courses.kpi");
  const locale = await getLocale();
  const { attendance, participation, homework, average } = view;

  const kpis = [
    {
      label: t("attendance"),
      value: attendance ? formatPercent(attendance.rate, locale) : "—",
      sub: attendance
        ? t("attendanceSub", { x: attendance.attended, y: attendance.counted })
        : t("noData"),
    },
    {
      label: t("participation"),
      value: participation !== null ? formatScore(participation, locale) : "—",
      sub: t("weeksAverage"),
    },
    {
      label: t("homework"),
      value: homework !== null ? formatScore(homework, locale) : "—",
      sub: t("weeksAverage"),
    },
    {
      label: t("average"),
      value: average ? t("averageValue", { letter: average.letter, score: average.score }) : "—",
      sub: average?.final ? t("final") : t("provisional"),
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3.5">
      {kpis.map((kpi) => (
        <div
          key={kpi.label}
          className={cn(shellCard, "flex flex-col gap-1 px-4 py-3.5 lg:px-4.5 lg:py-4")}
        >
          <dt className="text-[13px] text-shell-muted">{kpi.label}</dt>
          <dd className="font-heading text-[22px] font-bold text-navy lg:text-[26px]">
            {kpi.value}
          </dd>
          <dd className="text-xs text-shell-muted">{kpi.sub}</dd>
        </div>
      ))}
    </dl>
  );
}
