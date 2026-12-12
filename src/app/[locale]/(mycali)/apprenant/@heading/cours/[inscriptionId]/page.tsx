import { getTranslations } from "next-intl/server";
import { HeaderSubtitle } from "@/components/shell/AppHeader";
import { getCourse } from "@/server/learner/courses";

/** Sous-titre du header : le cours affiché. Même appel que la page (dédupliqué par `cache`). */
export default async function CourseHeading({
  params,
}: PageProps<"/[locale]/apprenant/cours/[inscriptionId]">) {
  const { inscriptionId } = await params;
  const view = await getCourse(inscriptionId);
  if (!view) return null;
  const t = await getTranslations("courses");
  const { program, level, classCode, room } = view.detail;
  return (
    <HeaderSubtitle>
      {t("subtitle", { program, level, classCode, room: room ?? "none" })}
    </HeaderSubtitle>
  );
}
