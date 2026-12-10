import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { ServiceWorker } from "@/components/ServiceWorker";
import { site } from "@/content/site";
import { isLocale, routing } from "@/i18n/routing";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    metadataBase: new URL(site.url),
    title: { default: t("homeTitle"), template: "%s" },
    description: t("homeDescription"),
    applicationName: "myCALI",
    appleWebApp: { capable: true, title: "myCALI", statusBarStyle: "black-translucent" },
    icons: { icon: "/favicon.ico", apple: "/icons/apple-touch-icon.png" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0d132d",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const messages = await getMessages();
  const t = await getTranslations("common");

  // Seuls les textes des composants client partagés partent dans le navigateur.
  const clientMessages = { header: messages.header, common: messages.common, zola: messages.zola };

  return (
    <html lang={locale} className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        <a
          href="#contenu"
          className="sr-only z-50 rounded-md bg-white px-4 py-3 font-semibold text-navy focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider messages={clientMessages}>{children}</NextIntlClientProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
