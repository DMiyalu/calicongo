import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ModuleSoon } from "@/components/mycali/ModuleSoon";
import { ProfileLinks } from "@/components/shell/ProfileLinks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const ts = await getTranslations("shell");
  return { title: t("mycaliSectionTitle", { section: ts("nav.profile") }) };
}

/**
 * Le titre est dans le header ; le contenu fera l'objet d'un module dédié. Sur mobile, les
 * rubriques sans onglet (Certificats) s'ouvrent d'ici.
 */
export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <ModuleSoon />
      <ProfileLinks role="apprenant" />
    </div>
  );
}
