import { io } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { HeaderSubtitle } from "@/components/shell/AppHeader";
import { formatLongDay, learnerTimeZone } from "@/lib/learner-home";
import { getLearnerHome } from "@/server/learner/home";

/**
 * Sous-titre du header de l'accueil. Lu à la requête (session, date du jour) : dans son
 * propre <Suspense>, pour que la navigation vers l'accueil affiche tout de suite la coque
 * et le squelette de la page (loading.tsx) au lieu d'attendre le serveur.
 */
export default function HomeHeading() {
  return (
    <Suspense fallback={null}>
      <HomeSubtitle />
    </Suspense>
  );
}

/** Même appel que la page (dédupliqué par `cache`). */
async function HomeSubtitle() {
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
