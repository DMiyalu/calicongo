import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { QueryProvider } from "@/components/mycali/QueryProvider";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Espaces connectés myCALI. La coque (sidebar, onglets mobiles) est rendue par le
 * layout de chaque espace (`<profil>/layout.tsx`) via src/components/shell/AppShell.
 * L'accès est protégé par src/proxy.ts et revérifié par chaque layout d'espace.
 */
export default async function MyCaliLayout({ children }: LayoutProps<"/[locale]">) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={{ common: messages.common, mycali: messages.mycali }}>
      <QueryProvider>{children}</QueryProvider>
    </NextIntlClientProvider>
  );
}
