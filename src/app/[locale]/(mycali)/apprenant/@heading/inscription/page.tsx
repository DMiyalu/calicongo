import { getTranslations } from "next-intl/server";
import { HeaderTitle } from "@/components/shell/AppHeader";

/** Route hors navigation : la page fournit son titre au header. */
export default async function EnrollHeading() {
  const t = await getTranslations("home");
  return <HeaderTitle>{t("enrollPage.title")}</HeaderTitle>;
}
