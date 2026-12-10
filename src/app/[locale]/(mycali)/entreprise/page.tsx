import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoon } from "@/components/mycali/ComingSoon";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const tm = await getTranslations("mycali");
  return { title: t("mycaliTitle", { role: tm("roles.entreprise") }) };
}

/** Squelette vide : écrans à concevoir d'après l'ancienne plateforme. */
export default function Page() {
  return <ComingSoon role="entreprise" />;
}
