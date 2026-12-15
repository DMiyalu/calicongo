import { getTranslations } from "next-intl/server";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import type { ProgramOffer } from "@/server/learner/types";
import { ProgramOfferCard } from "./ProgramOfferCard";

/**
 * Offre de programmes ouverts à l'inscription : consigne, puis grille de cartes.
 * Affichée sur l'accueil d'un apprenant sans programme et sur la page Onboarding.
 */
export async function ProgramOffers({
  sectionId,
  offers,
}: {
  /** Identifiant de la section repliable (état mémorisé par page). */
  sectionId: string;
  offers: readonly ProgramOffer[];
}) {
  const t = await getTranslations("home");
  return (
    <div className="flex animate-[rise_0.45s_ease_both] flex-col gap-3">
      {/* Sur mobile, le header n'a pas de sous-titre : la consigne est rappelée ici. */}
      <p className="text-sm text-shell-muted lg:hidden">{t("subtitle.new")}</p>
      <CollapsibleSection id={sectionId} title={t("programs.offer")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <ProgramOfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      </CollapsibleSection>
    </div>
  );
}
