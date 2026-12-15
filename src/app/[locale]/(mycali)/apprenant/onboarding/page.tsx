import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProgramOffers } from "@/components/learner/home/ProgramOffers";
import { getProgramOffers } from "@/server/learner/home";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const ts = await getTranslations("shell");
  return { title: t("mycaliSectionTitle", { section: ts("nav.onboarding") }) };
}

/**
 * Onboarding : l'offre de programmes, toujours accessible, pour souscrire à un premier
 * programme ou à un autre. Le titre et le sous-titre sont dans le header.
 */
export default async function OnboardingPage() {
  const offers = await getProgramOffers();
  return <ProgramOffers sectionId="onboarding-offer" offers={offers} />;
}
