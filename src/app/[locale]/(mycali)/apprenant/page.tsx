import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const tm = await getTranslations("mycali");
  return { title: t("mycaliTitle", { role: tm("roles.apprenant") }) };
}

/** Accueil apprenant : volontairement VIDE (contenu conçu dans un module dédié). */
export default function LearnerPage() {
  return <div />;
}
