import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ModuleSoon } from "@/components/mycali/ModuleSoon";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const th = await getTranslations("home");
  return { title: t("mycaliSectionTitle", { section: th("enrollPage.title") }) };
}

/**
 * Inscription à un programme : `?programme=[id]&session=[id]`, depuis « S'inscrire ».
 * Route prévue, vide : le parcours (programme, niveau, campus, vacation, coupon,
 * paiement) fera l'objet du module suivant.
 */
export default function Page() {
  return <ModuleSoon />;
}
