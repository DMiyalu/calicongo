import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CourseCard } from "@/components/learner/courses/CourseCard";
import { CourseKpis } from "@/components/learner/courses/CourseKpis";
import { CoursePicker } from "@/components/learner/courses/CoursePicker";
import { CourseTabs } from "@/components/learner/courses/CourseTabs";
import { GradesPanel } from "@/components/learner/courses/GradesPanel";
import { WeeklyTracking } from "@/components/learner/courses/WeeklyTracking";
import { getCourse, getLearnerCourses } from "@/server/learner/courses";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const ts = await getTranslations("shell");
  return { title: t("mycaliSectionTitle", { section: ts("nav.courses") }) };
}

const statusKey = { en_cours: "active", suspendu: "paused", acheve: "done" } as const;

/**
 * Un cours de l'apprenant : choix du cours, fiche, indicateurs, puis les onglets
 * « Suivi hebdomadaire » et « Notes et bulletin » (?vue=), qui partagent les mêmes
 * données. Le titre et le sous-titre sont dans le header (slot @heading).
 */
export default async function CoursePage({
  params,
}: PageProps<"/[locale]/apprenant/cours/[inscriptionId]">) {
  const { inscriptionId } = await params;
  const [courses, view] = await Promise.all([getLearnerCourses(), getCourse(inscriptionId)]);
  if (!view) notFound();

  const t = await getTranslations("courses");
  const ts = await getTranslations("status");

  return (
    <div className="flex animate-[rise_0.45s_ease_both] flex-col gap-5">
      <CoursePicker
        label={t("choose")}
        activeId={view.detail.enrollmentId}
        items={courses.map((c) => ({
          id: c.enrollmentId,
          label: `${c.shortProgram} · ${c.level}`,
          status: c.status,
          statusLabel: ts(statusKey[c.status]),
        }))}
      />
      <CourseCard view={view} />
      <CourseKpis view={view} />
      <CourseTabs
        label={t("tab.label")}
        tabs={[
          { value: "suivi", label: t("tab.weekly"), content: <WeeklyTracking view={view} /> },
          { value: "notes", label: t("tab.grades"), content: <GradesPanel view={view} /> },
        ]}
      />
    </div>
  );
}
