import { getTranslations } from "next-intl/server";
import { FlowHeading } from "@/components/learner/enrollment/FlowHeading";
import { enrollHeading } from "@/components/learner/enrollment/heading";
import { getEnrollmentFlow } from "@/server/learner/enrollment";

/**
 * Places restantes et paiement lus à chaque requête : la navigation entre étapes attend le
 * rendu serveur (l'étape affichée reste visible) au lieu d'afficher un squelette.
 */
export const instant = false;

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/**
 * Titre « Inscription » et sous-titre « CALI Classic English · Level 3 · Session de
 * février 2027 ». Même appel que la page (dédupliqué par `cache`).
 */
export default async function EnrollHeading({
  searchParams,
}: PageProps<"/[locale]/apprenant/inscription">) {
  const sp = await searchParams;
  const flow = await getEnrollmentFlow(
    one(sp.programme) ?? "cali-classic-english",
    one(sp.session),
    one(sp.ville),
    one(sp.campus),
    one(sp.creneau),
  );
  if (flow.kind !== "flow") {
    const t = await getTranslations("enroll");
    return <FlowHeading title={t("title")} subtitle={null} short={null} />;
  }
  return <FlowHeading {...await enrollHeading(flow.recap)} />;
}
