import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Confirmation } from "@/components/learner/enrollment/Confirmation";
import { RecapCard } from "@/components/learner/enrollment/RecapCard";
import { getConfirmation } from "@/server/learner/enrollment";

/**
 * Places restantes et paiement lus à chaque requête : la navigation entre étapes attend le
 * rendu serveur (l'étape affichée reste visible) au lieu d'afficher un squelette.
 */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const te = await getTranslations("enroll");
  return { title: t("mycaliSectionTitle", { section: te("title") }) };
}

/** Inscription confirmée : reçu et « En attente d'affectation ». */
export default async function ConfirmationPage({
  params,
}: PageProps<"/[locale]/apprenant/inscription/confirmation/[inscriptionId]">) {
  const { inscriptionId } = await params;
  const view = await getConfirmation(inscriptionId);
  if (!view) notFound();
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="animate-[rise_0.45s_ease_both] lg:rounded-shell-card lg:border lg:border-shell-line lg:bg-surface lg:p-6">
        <Confirmation view={view} />
      </section>
      <RecapCard recap={view.recap} className="max-lg:hidden" />
    </div>
  );
}
