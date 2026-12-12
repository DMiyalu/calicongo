import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { AuthFlow } from "@/components/auth/AuthFlow";
import { isLocale, routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const l = await rootLocale();
  const t = await getTranslations("meta");
  return pageMetadata({
    locale: isLocale(l) ? l : routing.defaultLocale,
    path: "/creer-un-compte",
    title: t("registrationTitle"),
    description: t("registrationDescription"),
  });
}

/** Création de compte en 2 étapes : profil et vérification, puis informations personnelles. */
export default function SignupPage() {
  return <AuthFlow mode="signup" />;
}
