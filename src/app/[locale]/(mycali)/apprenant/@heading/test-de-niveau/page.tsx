import { getTranslations } from "next-intl/server";
import { HeaderTitle } from "@/components/shell/AppHeader";

/** Route hors navigation : la page fournit son titre au header. */
export default async function LevelTestHeading() {
  const t = await getTranslations("enroll");
  return <HeaderTitle>{t("testPage")}</HeaderTitle>;
}
