import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shell/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const ts = await getTranslations("shell");
  return { title: t("mycaliSectionTitle", { section: ts("nav.certificates") }) };
}

/** Titre seul : le contenu fera l'objet d'un module dédié. */
export default async function Page() {
  const t = await getTranslations("shell");
  return <PageHeader title={t("nav.certificates")} />;
}
