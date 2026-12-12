import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EmailConfirm } from "@/components/auth/EmailConfirm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("emailConfirmTitle"), robots: { index: false, follow: false } };
}

/** Lien reçu par e-mail : `<site>/connexion/email#token=…` (confirmation de l'adresse). */
export default function EmailConfirmPage() {
  return <EmailConfirm />;
}
