import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AppShell, AppShellFallback } from "@/components/shell/AppShell";
import { isLocale, routing } from "@/i18n/routing";
import { getLearnerState, requireSpace } from "@/lib/server/space";

/** Espace apprenant : socle commun des espaces connectés, configuration « apprenant ». */
export default function Layout({ children, heading }: LayoutProps<"/[locale]/apprenant">) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <LearnerShell heading={heading}>{children}</LearnerShell>
    </Suspense>
  );
}

async function LearnerShell({
  heading,
  children,
}: {
  heading: React.ReactNode;
  children: React.ReactNode;
}) {
  const l = await rootLocale();
  const locale = isLocale(l) ? l : routing.defaultLocale;
  const session = await requireSpace(locale, "apprenant");
  const t = await getTranslations("learner");
  const state = await getLearnerState();
  const subtitle =
    state.status === "sans_programme"
      ? t("noProgram")
      : state.level
        ? t("programLevel", { program: state.program, level: state.level })
        : state.program;
  return (
    <AppShell
      role="apprenant"
      locale={locale}
      session={session}
      subtitle={subtitle}
      heading={heading}
    >
      {children}
    </AppShell>
  );
}
