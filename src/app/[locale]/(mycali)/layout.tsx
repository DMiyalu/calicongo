/* eslint-disable jsx-a11y/anchor-is-valid -- liens href="#" en attente des écrans/API correspondants (à remplacer, puis retirer cette exception) */
import type { Metadata } from "next";
import Image from "next/image";
import { locale as rootLocale } from "next/root-params";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { QueryProvider } from "@/components/mycali/QueryProvider";
import { Link } from "@/i18n/navigation";
import { isLocale, routing } from "@/i18n/routing";
import { signOut } from "@/lib/actions/auth";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const navKeys = [
  ["home", 0],
  ["courses", 0],
  ["practice", 0],
  ["progress", 0],
  ["grades", 0],
  ["homework", 2],
  ["certificates", 0],
  ["payments", 1],
  ["profile", 0],
] as const;

/**
 * Espace myCALI (PROVISOIRE). L'accès est protégé par src/proxy.ts
 * (cookie de session factice posé à la connexion).
 */
export default async function MyCaliLayout({ children }: LayoutProps<"/[locale]">) {
  const l = await rootLocale();
  const locale = isLocale(l) ? l : routing.defaultLocale;
  const t = await getTranslations("mycali");
  const tc = await getTranslations("common");
  const messages = await getMessages();

  return (
    <div className="flex min-h-svh flex-col bg-cream text-ink-soft lg:flex-row">
      <nav
        aria-label={t("navLabel")}
        className="flex shrink-0 flex-col gap-4 bg-navy p-4 text-white lg:sticky lg:top-0 lg:h-svh lg:w-64 lg:p-6"
      >
        <Link href="/" className="self-start rounded-lg bg-white px-3 py-2">
          <Image
            src="/images/brand/logo-cali-horizontal.png"
            alt={tc("logoHomeAlt")}
            width={552}
            height={66}
            sizes="200px"
            className="h-6 w-auto"
          />
        </Link>
        <ul className="-mx-1 no-scrollbar flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:mt-4 lg:flex-col lg:overflow-visible lg:px-0">
          {navKeys.map(([key, badge], i) => (
            <li key={key} className="shrink-0">
              <a
                href="#"
                aria-current={i === 0 ? "page" : undefined}
                className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10 aria-[current=page]:bg-glory aria-[current=page]:text-white"
              >
                {t(`nav.${key}`)}
                {badge > 0 && (
                  <span
                    className="rounded-full bg-gold px-2 text-xs font-bold text-navy"
                    aria-label={t("learner.badge", { count: badge })}
                  >
                    {badge}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
        <form action={signOut.bind(null, locale)} className="lg:mt-auto">
          <button
            type="submit"
            className="text-sm font-semibold text-white/80 underline-offset-2 hover:text-white hover:underline"
          >
            {t("signOut")}
          </button>
        </form>
      </nav>
      <main id="contenu" className="min-w-0 flex-1 px-5 py-8 md:px-10">
        <p className="mb-6 rounded-lg border border-dashed border-stone px-3 py-2 text-caption text-muted">
          {t("provisional")}
        </p>
        <NextIntlClientProvider messages={{ common: messages.common, mycali: messages.mycali }}>
          <QueryProvider>{children}</QueryProvider>
        </NextIntlClientProvider>
      </main>
    </div>
  );
}
