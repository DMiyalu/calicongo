import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { NAVIGATION } from "@/config/navigation";
import type { Locale } from "@/i18n/routing";
import type { SpaceRole } from "@/lib/roles";
import { getShellUser, getUnreadChats } from "@/lib/server/space";
import type { Session } from "@/lib/session";
import { BottomTabs } from "./BottomTabs";
import { MobileTopBar } from "./MobileTopBar";
import { Sidebar } from "./Sidebar";
import { parseSide, SIDEBAR_COOKIE } from "./sidebar-state";
import type { ShellData } from "./types";

/**
 * Coque COMMUNE des espaces connectés (tous les profils) : sidebar repliable sur
 * ordinateur, barre du haut + barre d'onglets sur mobile. Le profil n'intervient que
 * via sa configuration (src/config/navigation.ts) : aucun profil n'est cité ici.
 * À rendre dans un <Suspense> (cookies de session et de préférence).
 */
export async function AppShell({
  role,
  locale,
  session,
  subtitle,
  children,
}: {
  role: SpaceRole;
  locale: Locale;
  session: Session;
  /** Sous-titre de la carte profil, fourni par le profil. */
  subtitle: string;
  children: React.ReactNode;
}) {
  const nav = NAVIGATION[role];
  const t = await getTranslations("shell");
  const tc = await getTranslations("common");
  const side = parseSide((await cookies()).get(SIDEBAR_COOKIE)?.value);
  const user = await getShellUser(session, locale);

  const labels: ShellData["labels"] = {};
  const badges: ShellData["badges"] = {};
  for (const item of nav.items) {
    const label = t(item.labelKey);
    labels[item.key] = { label, short: item.shortLabelKey ? t(item.shortLabelKey) : label };
    if (item.badge === "unreadChats") {
      const count = getUnreadChats(session);
      badges[item.key] = { count, label: t("unread", { count }) };
    }
  }

  const data: ShellData = {
    nav,
    locale,
    side,
    labels,
    badges,
    user: { name: user.name ?? t("profileFallback"), initials: user.initials, subtitle },
    text: {
      brand: t("brand"),
      space: t(nav.spaceLabelKey),
      sealAlt: tc("sealAlt"),
      publicSite: t("publicSite"),
      myRecord: t("nav.myRecord"),
      logout: t("logout"),
      collapse: t("collapse"),
      expand: t("expand"),
    },
  };

  return (
    <div className="min-h-dvh bg-app-bg font-sans text-navy lg:flex lg:items-start lg:gap-4 lg:p-4">
      <Sidebar data={data} />
      <MobileTopBar
        brand={data.text.brand}
        sealAlt={data.text.sealAlt}
        homeLabel={data.text.publicSite}
      />
      <main
        id="contenu"
        className="min-w-0 flex-1 px-4 pt-2 pb-[calc(100px+env(safe-area-inset-bottom))] lg:px-6 lg:pt-6 lg:pb-12"
      >
        <div className="mx-auto w-full max-w-295">{children}</div>
      </main>
      <BottomTabs data={data} />
    </div>
  );
}

/** Repli pendant la lecture de la session : fond de l'application, sans contenu. */
export function AppShellFallback() {
  return <div className="min-h-dvh bg-app-bg" />;
}
