import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { EnrollmentFlow } from "@/components/learner/enrollment/EnrollmentFlow";
import { NoLevelState } from "@/components/learner/enrollment/NoLevelState";
import { buttonOutline, shellCard } from "@/components/ui/shell-styles";
import { Link, redirect } from "@/i18n/navigation";
import { parseStep, reachableStep } from "@/lib/enrollment";
import { cn } from "@/lib/utils";
import { getEnrollmentFlow } from "@/server/learner/enrollment";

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

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/**
 * Parcours d'inscription : `?programme=[id]&session=[id]&etape=session|campus|creneau|paiement`
 * (plus `ville`, `campus`, `creneau`). Les données de l'étape sont chargées ici, côté
 * serveur ; les sélections, le compte à rebours et le paiement sont dans EnrollmentFlow.
 */
export default async function EnrollPage({
  searchParams,
}: PageProps<"/[locale]/apprenant/inscription">) {
  const sp = await searchParams;
  const programId = one(sp.programme) ?? "cali-classic-english";
  const flow = await getEnrollmentFlow(
    programId,
    one(sp.session),
    one(sp.ville),
    one(sp.campus),
    one(sp.creneau),
  );

  if (flow.kind === "enrolled") {
    redirect({
      href: `/apprenant/inscription/confirmation/${encodeURIComponent(flow.enrollmentId)}`,
      locale: await getLocale(),
    });
  }
  if (flow.kind === "no_level") return <NoLevelState program={flow.program.name} />;
  if (flow.kind !== "flow") {
    const t = await getTranslations("enroll");
    return (
      <div className={cn(shellCard, "flex flex-col items-start gap-3 p-6")}>
        <p className="text-sm text-shell-ink">{t("notFound")}</p>
        <Link href="/apprenant" className={buttonOutline}>
          {t("backHome")}
        </Link>
      </div>
    );
  }

  const { choices, reservation } = flow;
  const holdMatches =
    !!reservation &&
    reservation.sessionId === choices.sessionId &&
    reservation.campusId === choices.campusId &&
    reservation.slotId === choices.slotId;
  // Réservation en cours sans étape demandée : on reprend au paiement.
  const wanted = sp.etape ? parseStep(one(sp.etape)) : reservation ? "paiement" : "session";
  const step = reachableStep(wanted, {
    session: !!choices.sessionId,
    campus: !!choices.campusId,
    slot: !!choices.slotId,
    reservation: holdMatches,
  });

  return (
    <EnrollmentFlow
      key={[
        step,
        choices.sessionId,
        choices.city,
        choices.campusId,
        choices.slotId,
        reservation?.id,
      ].join("|")}
      flow={flow}
      step={step}
    />
  );
}
