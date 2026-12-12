import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { buttonPrimary, shellCard } from "@/components/ui/shell-styles";
import { Link, redirect } from "@/i18n/navigation";
import { defaultCourseId } from "@/lib/learner-courses";
import { cn } from "@/lib/utils";
import { getLearnerCourses } from "@/server/learner/courses";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const ts = await getTranslations("shell");
  return { title: t("mycaliSectionTitle", { section: ts("nav.courses") }) };
}

/**
 * Mes cours : ouvre le cours par défaut (la première inscription en cours, sinon la plus
 * récente). Sans inscription : état vide, avec un lien vers l'accueil et ses programmes.
 */
export default async function CoursesPage() {
  const courses = await getLearnerCourses();
  const id = defaultCourseId(courses);
  if (id) {
    redirect({ href: `/apprenant/cours/${encodeURIComponent(id)}`, locale: await getLocale() });
  }

  const t = await getTranslations("courses");
  return (
    <div
      className={cn(
        shellCard,
        "flex max-w-xl animate-[rise_0.45s_ease_both] flex-col items-start gap-3 p-5",
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-bold text-navy">{t("empty")}</h2>
        <p className="text-sm text-shell-muted">{t("emptyText")}</p>
      </div>
      <Link href="/apprenant" className={buttonPrimary}>
        {t("emptyCta")}
      </Link>
    </div>
  );
}
