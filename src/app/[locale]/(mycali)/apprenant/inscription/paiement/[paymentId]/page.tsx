import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PaymentWaiting } from "@/components/learner/enrollment/PaymentWaiting";
import { RecapCard } from "@/components/learner/enrollment/RecapCard";
import { redirect } from "@/i18n/navigation";
import { flowHref } from "@/lib/enrollment";
import { getPayment } from "@/server/learner/enrollment";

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

/**
 * Attente de la confirmation du paiement : mobile money, et retour de la page carte
 * (`?retour=1`). Un paiement déjà confirmé mène à la confirmation.
 */
export default async function PaymentPage({
  params,
  searchParams,
}: PageProps<"/[locale]/apprenant/inscription/paiement/[paymentId]">) {
  const [{ paymentId }, sp] = await Promise.all([params, searchParams]);
  const view = await getPayment(paymentId);
  if (!view) notFound();
  if (view.enrollmentId) {
    redirect({
      href: `/apprenant/inscription/confirmation/${encodeURIComponent(view.enrollmentId)}`,
      locale: await getLocale(),
    });
  }
  // Sans choix explicites, le parcours reprend ceux de la réservation en cours.
  const retryHref = flowHref(view.programId, "paiement", { sessionId: view.sessionId });
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="animate-[rise_0.45s_ease_both] lg:rounded-shell-card lg:border lg:border-shell-line lg:bg-surface">
        <PaymentWaiting view={view} retryHref={retryHref} isReturn={sp.retour === "1"} />
      </section>
      <RecapCard recap={view.recap} className="max-lg:hidden" />
    </div>
  );
}
