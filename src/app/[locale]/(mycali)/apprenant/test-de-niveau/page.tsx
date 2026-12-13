import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ModuleSoon } from "@/components/mycali/ModuleSoon";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const te = await getTranslations("enroll");
  return { title: t("mycaliSectionTitle", { section: te("testPage") }) };
}

/** Réservation et paiement du test de niveau : route prévue, vide (module à venir). */
export default function Page() {
  return <ModuleSoon />;
}
