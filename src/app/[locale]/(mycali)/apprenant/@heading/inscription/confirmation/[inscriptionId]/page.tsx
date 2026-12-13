import { getTranslations } from "next-intl/server";
import { FlowHeading } from "@/components/learner/enrollment/FlowHeading";
import { enrollHeading } from "@/components/learner/enrollment/heading";
import { getConfirmation } from "@/server/learner/enrollment";

/**
 * Places restantes et paiement lus à chaque requête : la navigation entre étapes attend le
 * rendu serveur (l'étape affichée reste visible) au lieu d'afficher un squelette.
 */
export const instant = false;

/** Header de la confirmation. Même appel que la page (dédupliqué par `cache`). */
export default async function ConfirmationHeading({
  params,
}: PageProps<"/[locale]/apprenant/inscription/confirmation/[inscriptionId]">) {
  const { inscriptionId } = await params;
  const view = await getConfirmation(inscriptionId);
  if (!view) {
    const t = await getTranslations("enroll");
    return <FlowHeading title={t("title")} subtitle={null} short={null} />;
  }
  return <FlowHeading {...await enrollHeading(view.recap)} />;
}
