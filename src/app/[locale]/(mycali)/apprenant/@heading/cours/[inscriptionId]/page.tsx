import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { HeaderSubtitle } from "@/components/shell/AppHeader";
import { getCourse } from "@/server/learner/courses";

/**
 * Sous-titre du header : le cours affiché. Lu à la requête (session) : dans son propre
 * <Suspense>, pour que la navigation affiche tout de suite la coque et le squelette du cours.
 */
export default function CourseHeading({
  params,
}: PageProps<"/[locale]/apprenant/cours/[inscriptionId]">) {
  return (
    <Suspense fallback={null}>
      <CourseSubtitle params={params} />
    </Suspense>
  );
}

/** Même appel que la page (dédupliqué par `cache`). */
async function CourseSubtitle({ params }: { params: Promise<{ inscriptionId: string }> }) {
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
