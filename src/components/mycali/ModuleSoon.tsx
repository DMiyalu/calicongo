import { getTranslations } from "next-intl/server";

/** Contenu d'une rubrique pas encore conçue. Le titre est dans le header (AppHeader). */
export async function ModuleSoon() {
  const t = await getTranslations("shell");
  return <p className="text-sm text-shell-muted">{t("soon")}</p>;
}
