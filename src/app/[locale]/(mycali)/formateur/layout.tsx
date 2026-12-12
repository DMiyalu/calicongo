import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AppShell, AppShellFallback } from "@/components/shell/AppShell";
import { isLocale, routing } from "@/i18n/routing";
import { requireSpace } from "@/lib/server/space";

/** Espace formateur : socle commun des espaces connectés, configuration « formateur ». */
export default function Layout({ children, heading }: LayoutProps<"/[locale]/formateur">) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <TrainerShell heading={heading}>{children}</TrainerShell>
    </Suspense>
  );
}

async function TrainerShell({
  heading,
  children,
}: {
  heading: React.ReactNode;
  children: React.ReactNode;
}) {
  const l = await rootLocale();
  const locale = isLocale(l) ? l : routing.defaultLocale;
  const session = await requireSpace(locale, "formateur");
  const t = await getTranslations("shell");
  const subtitle = t("roleLabel.formateur");
  return (
    <AppShell
      role="formateur"
      locale={locale}
      session={session}
      subtitle={subtitle}
      heading={heading}
    >
      {children}
    </AppShell>
  );
}
