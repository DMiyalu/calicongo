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
    path: "/connexion",
    title: t("loginTitle"),
    description: t("loginDescription"),
  });
}

/** Connexion par code (SMS ou e-mail), sans mot de passe. */
export default function LoginPage() {
  return <AuthFlow mode="login" />;
}
