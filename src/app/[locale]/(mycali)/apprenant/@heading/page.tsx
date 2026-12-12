import { io } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { HeaderSubtitle } from "@/components/shell/AppHeader";
import { formatLongDay, learnerTimeZone } from "@/lib/learner-home";
import { getLearnerHome } from "@/server/learner/home";

/** Sous-titre du header de l'accueil. Même appel que la page (dédupliqué par `cache`). */
export default async function HomeHeading() {
  const home = await getLearnerHome();
  const t = await getTranslations("home");
  if (home.state === "sans_programme") return <HeaderSubtitle>{t("subtitle.new")}</HeaderSubtitle>;
  const locale = await getLocale();
  // Date du jour : calculée à la requête.
  await io();
  const date = formatLongDay(new Date(), locale, learnerTimeZone(home));
  return (
    <HeaderSubtitle>{t("subtitle.enrolled", { date, count: home.activeCount })}</HeaderSubtitle>
  );
}
