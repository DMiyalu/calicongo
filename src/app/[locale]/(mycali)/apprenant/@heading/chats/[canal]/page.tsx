import { getTranslations } from "next-intl/server";
import { HeaderSubtitle } from "@/components/shell/AppHeader";

/** Sous-titre du header des Chats. */
export default async function ChatsHeading() {
  const t = await getTranslations("chats");
  return <HeaderSubtitle>{t("subtitle")}</HeaderSubtitle>;
}
