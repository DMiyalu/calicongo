import { getTranslations } from "next-intl/server";
import { HeaderSubtitle } from "@/components/shell/AppHeader";

/** Sous-titre du header d'Onboarding : la même consigne que l'accueil sans programme. */
export default async function OnboardingHeading() {
  const t = await getTranslations("home");
  return <HeaderSubtitle>{t("subtitle.new")}</HeaderSubtitle>;
}
