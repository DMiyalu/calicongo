import Image from "next/image";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { BackArrow } from "@/components/auth/AuthPrimitives";
import { ByMode, LangSwitch } from "@/components/auth/AuthChrome";
import { UnderlineLink } from "@/components/UnderlineLink";
import { Link } from "@/i18n/navigation";

/**
 * Connexion et création de compte : panneau photo + colonne formulaire.
 * Sous 900px, la photo devient un bandeau de 270px et le formulaire une
 * feuille blanche aux coins arrondis qui la chevauche de 24px.
 * Pas de header ni de footer du site, pas de Mister Zola.
 */
export default async function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  const t = await getTranslations("authFlow");
  const tc = await getTranslations("common");
  const messages = await getMessages();

  const bigTitle = (text: string) => (
    <>
      {text}
      <span className="text-gold">.</span>
    </>
  );

  return (
    <NextIntlClientProvider
      messages={{ common: messages.common, header: messages.header, authFlow: messages.authFlow }}
    >
      <div className="min-h-svh overflow-x-clip bg-white text-navy min-[900px]:flex">
        {/* Panneau photo (bandeau sur mobile) */}
        <aside className="relative h-[270px] overflow-hidden bg-navy min-[900px]:flex min-[900px]:h-auto min-[900px]:min-h-svh min-[900px]:flex-[1_1_560px] min-[900px]:flex-col">
          <Image
            src="/images/photos/students.jpg"
            alt={t("aside.imageAlt")}
            fill
            preload
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 900px) 45vw, 100vw"
            className="object-cover object-[center_30%] min-[900px]:object-[center_35%]"
          />
          <span aria-hidden className="absolute inset-0 veil-auth-mobile min-[900px]:veil-auth" />

          <div className="relative flex h-full flex-col justify-between px-5 pt-5 pb-11 min-[900px]:h-auto min-[900px]:flex-1 min-[900px]:gap-12 min-[900px]:px-14 min-[900px]:pt-10 min-[900px]:pb-12">
            <div className="flex items-center justify-between min-[900px]:justify-start">
              <Link
                href="/"
                aria-label={t("backToSite")}
                className="inline-flex size-11 items-center justify-center rounded-full bg-white/16 text-white transition-colors hover:bg-white/25 min-[900px]:hidden"
              >
                <BackArrow />
              </Link>
              <Link href="/" aria-label={tc("logoHomeAlt")} className="flex">
                <Image
                  src="/images/brand/logo-cali-blanc.png"
                  alt={tc("logoAlt")}
                  width={552}
                  height={66}
                  sizes="300px"
                  className="h-[21px] w-auto min-[900px]:h-9"
                />
              </Link>
              <span className="flex w-11 justify-end min-[900px]:hidden">
                <LangSwitch variant="light" />
              </span>
            </div>

            <div>
              <p className="font-heading text-[52px] leading-none font-extrabold tracking-[-0.04em] text-white min-[900px]:mb-[18px] min-[900px]:text-[clamp(4.5rem,7.2vw,6.5rem)] min-[900px]:leading-[0.98] min-[900px]:tracking-[-0.045em]">
                <ByMode
                  login={bigTitle(t("aside.loginTitle"))}
                  signup={bigTitle(t("aside.signupTitle"))}
                />
              </p>
              <p className="hidden max-w-[480px] text-[19px] leading-[1.55] text-white/85 min-[900px]:block">
                <ByMode login={t("aside.loginText")} signup={t("aside.signupText")} />
              </p>
              <div className="mt-10 hidden flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/16 pt-6 min-[900px]:flex">
                <Image
                  src="/images/brand/ambassade-blanc.png"
                  alt={t("aside.embassyAlt")}
                  width={422}
                  height={56}
                  className="h-7 w-auto opacity-80"
                />
                <Image
                  src="/images/brand/ets-toefl-gre-blanc.png"
                  alt={t("aside.etsAlt")}
                  width={294}
                  height={159}
                  className="h-[34px] w-auto opacity-80"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Colonne formulaire (feuille blanche sur mobile) */}
        <div className="relative -mt-6 flex min-w-0 flex-col rounded-t-3xl bg-white min-[900px]:mt-0 min-[900px]:flex-[1.25_1_560px] min-[900px]:rounded-none">
          <div className="flex flex-1 flex-col gap-10 px-5 pt-6 pb-10 min-[900px]:px-14 min-[900px]:pt-8">
            <div className="hidden items-center justify-between gap-4 text-sm min-[900px]:flex">
              <UnderlineLink
                href="/"
                className="inline-flex items-center gap-2 font-semibold text-slate hover:text-navy"
              >
                <BackArrow />
                {t("backToSite")}
              </UnderlineLink>
              <LangSwitch variant="dark" />
            </div>

            <main id="contenu" className="flex flex-1 items-center justify-center">
              <div className="w-full max-w-[460px]">{children}</div>
            </main>

            <p className="text-center text-xs text-muted min-[900px]:text-left min-[900px]:text-[13px]">
              <span className="min-[900px]:hidden">{t("copyrightShort")}</span>
              <span className="hidden min-[900px]:inline">{t("copyright")}</span>
            </p>
          </div>
        </div>
      </div>
    </NextIntlClientProvider>
  );
}
