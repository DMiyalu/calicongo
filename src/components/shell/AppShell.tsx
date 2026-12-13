import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { NAVIGATION } from "@/config/navigation";
import type { Locale } from "@/i18n/routing";
import type { SpaceRole } from "@/lib/roles";
import { getShellUser, getUnreadChats, getUnreadNotifications } from "@/lib/server/space";
import type { Session } from "@/lib/session";
import { AppHeader } from "./AppHeader";
import { BottomTabs } from "./BottomTabs";
import { Sidebar } from "./Sidebar";
import { parseSide, SIDEBAR_COOKIE } from "./sidebar-state";
import type { ShellData } from "./types";

/**
 * Coque COMMUNE des espaces connectés (tous les profils), style monday : fond blanc,
 * sidebar repliable séparée du contenu par une ligne verticale, header à droite de la
 * ligne (titre, sous-titre, notifications, aide) ; barre du haut et onglets sur mobile. Le profil n'intervient que
 * via sa configuration (src/config/navigation.ts) : aucun profil n'est cité ici.
 * À rendre dans un <Suspense> (cookies de session et de préférence).
 */
export async function AppShell({
  role,
  locale,
  session,
  subtitle,
  heading,
  children,
}: {
  role: SpaceRole;
  locale: Locale;
  session: Session;
  /** Sous-titre de la carte profil, fourni par le profil. */
  subtitle: string;
  /** Slot `@heading` de l'espace : sous-titre (ou titre hors navigation) fourni par la page. */
  heading: React.ReactNode;
  children: React.ReactNode;
}) {
  const nav = NAVIGATION[role];
  const t = await getTranslations("shell");
  const tc = await getTranslations("common");
  const side = parseSide((await cookies()).get(SIDEBAR_COOKIE)?.value);
  const [user, unreadNotifications] = await Promise.all([
    getShellUser(session, locale),
    getUnreadNotifications(role),
  ]);

  const labels: ShellData["labels"] = {};
  const badges: ShellData["badges"] = {};
  for (const item of nav.items) {
    const label = t(item.labelKey);
    labels[item.key] = { label, short: item.shortLabelKey ? t(item.shortLabelKey) : label };
    if (item.badge === "unreadChats") {
      const count = await getUnreadChats(session);
      badges[item.key] = { count, label: t("unread", { count }) };
    }
  }

  const data: ShellData = {
    nav,
    locale,
    side,
    labels,
    badges,
    notifications: {
      count: unreadNotifications,
      label: t("unreadNotifications", { count: unreadNotifications }),
    },
    user: { name: user.name ?? t("profileFallback"), initials: user.initials, subtitle },
    text: {
      space: t(nav.spaceLabelKey),
      sealAlt: tc("sealAlt"),
      publicSite: t("publicSite"),
      myRecord: t("nav.myRecord"),
      logout: t("logout"),
      collapse: t("collapse"),
      expand: t("expand"),
      notifications: t("notifications"),
      help: t("help"),
      back: t("back"),
    },
  };

  return (
    <div className="min-h-dvh bg-app-bg font-sans text-shell-ink lg:flex">
      <Sidebar data={data} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader data={data} heading={heading} />
        <main
          id="contenu"
          className="min-w-0 flex-1 px-4 pt-4 pb-[calc(84px+env(safe-area-inset-bottom))] lg:px-9 lg:pt-7 lg:pb-12"
        >
          <div className="mx-auto w-full max-w-295">{children}</div>
        </main>
      </div>
      <BottomTabs data={data} />
    </div>
  );
}

/** Repli pendant la lecture de la session : fond de l'application, sans contenu. */
export function AppShellFallback() {
  return <div className="min-h-dvh bg-app-bg" />;
}
