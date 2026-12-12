import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AppShell, AppShellFallback } from "@/components/shell/AppShell";
import { isLocale, routing } from "@/i18n/routing";
import { requireSpace } from "@/lib/server/space";

/** Espace entreprise : socle commun des espaces connectés, configuration « entreprise ». */
export default function Layout({ children, heading }: LayoutProps<"/[locale]/entreprise">) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <CompanyShell heading={heading}>{children}</CompanyShell>
    </Suspense>
  );
}

async function CompanyShell({
  heading,
  children,
}: {
  heading: React.ReactNode;
  children: React.ReactNode;
}) {
  const l = await rootLocale();
  const locale = isLocale(l) ? l : routing.defaultLocale;
  const session = await requireSpace(locale, "entreprise");
  const t = await getTranslations("shell");
  const subtitle = t("roleLabel.entreprise");
  return (
    <AppShell
      role="entreprise"
      locale={locale}
      session={session}
      subtitle={subtitle}
      heading={heading}
    >
      {children}
    </AppShell>
  );
}
