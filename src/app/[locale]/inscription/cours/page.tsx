import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { FlowHeader } from "@/components/FlowHeader";
import { RegistrationWizard } from "@/components/inscription/RegistrationWizard";
import { site } from "@/content/site";
import { isLocale, routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const l = await rootLocale();
  const t = await getTranslations("meta");
  return {
    ...pageMetadata({
      locale: isLocale(l) ? l : routing.defaultLocale,
      path: "/inscription/cours",
      title: t("courseTitle"),
      description: t("courseDescription"),
    }),
    robots: { index: false, follow: false },
  };
}

/** Inscription à un cours : page protégée par src/proxy.ts (compte connecté). */
export default async function CourseRegistrationPage() {
  const messages = await getMessages();
  const t = await getTranslations("registration");
  return (
    <div className="min-h-svh bg-cream text-ink-soft">
      <FlowHeader
        aside={
          <span className="text-sm text-muted">
            {t("help")}{" "}
            <a
              href={site.whatsapp.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-navy underline-offset-2 hover:text-bronze hover:underline"
            >
              {t("helpLink")}
            </a>
          </span>
        }
      />
      <main id="contenu">
        <NextIntlClientProvider
          messages={{ common: messages.common, registration: messages.registration }}
        >
          <RegistrationWizard />
        </NextIntlClientProvider>
      </main>
    </div>
  );
}
