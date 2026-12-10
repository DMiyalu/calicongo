import type { Metadata } from "next";
import Image from "next/image";
import { locale as rootLocale } from "next/root-params";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/connexion/LoginForm";
import { Link } from "@/i18n/navigation";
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

export default async function LoginPage() {
  const t = await getTranslations("login");
  const tc = await getTranslations("common");
  const messages = await getMessages();

  return (
    <div className="flex min-h-svh flex-wrap bg-cream text-ink-soft">
      <section className="flex flex-[1_1_420px] flex-col justify-between gap-10 bg-navy p-8 text-white md:p-12">
        <Link href="/" className="self-start rounded-lg bg-white px-3.5 py-2.5">
          <Image
            src="/images/brand/logo-cali-horizontal.png"
            alt={tc("logoHomeAlt")}
            width={552}
            height={66}
            preload
            loading="eager"
            sizes="270px"
            className="h-8 w-auto"
          />
        </Link>
        <div className="max-w-[460px]">
          <Image
            src="/images/brand/sceau-cali.png"
            alt={tc("sealAlt")}
            width={166}
            height={172}
            sizes="96px"
            className="size-24 rounded-full bg-white object-contain p-1"
          />
          <p className="mt-6 mb-3 font-heading text-[34px] leading-[1.15] font-bold">
            {t("welcome")}
          </p>
          <p className="text-link leading-[1.6] text-white/85">{t("welcomeText")}</p>
        </div>
        <p className="text-caption text-white/70">{t("founded")}</p>
      </section>

      <main id="contenu" className="flex flex-[999_1_480px] items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px]">
          <h1 className="mb-1.5 text-3xl font-bold text-navy">{t("title")}</h1>
          <p className="mb-5 text-muted">{t("intro")}</p>
          <NextIntlClientProvider messages={{ common: messages.common, login: messages.login }}>
            <LoginForm />
          </NextIntlClientProvider>
          <p className="mt-7 text-center text-small">
            {t("newHere")}{" "}
            <Link
              href="/inscription?programme=levelTest"
              className="font-semibold text-navy underline-offset-2 hover:text-bronze hover:underline"
            >
              {t("testLink")}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
