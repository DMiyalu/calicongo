import type { Metadata } from "next";
import { io } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { AnnouncementsFeed, type FeedView } from "@/components/learner/home/AnnouncementsFeed";
import { EnrollmentsTable } from "@/components/learner/home/EnrollmentsTable";
import { NextSessionCard } from "@/components/learner/home/NextSessionCard";
import { ProgramOfferCard } from "@/components/learner/home/ProgramOfferCard";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import { buttonLink, buttonOutlineSmall } from "@/components/ui/shell-styles";
import { Link } from "@/i18n/navigation";
import { formatRelative, learnerTimeZone } from "@/lib/learner-home";
import { getLearnerHome } from "@/server/learner/home";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const tm = await getTranslations("mycali");
  return { title: t("mycaliTitle", { role: tm("roles.apprenant") }) };
}

/**
 * Accueil de l'apprenant : « sans programme » ou « inscrit », choisi par les données
 * (src/server/learner/home.ts), sans bascule visible. Le titre et le sous-titre sont
 * dans le header (slot @heading).
 */
export default async function LearnerHomePage() {
  const home = await getLearnerHome();
  const t = await getTranslations("home");

  if (home.state === "sans_programme") {
    return (
      <div className="flex animate-[rise_0.45s_ease_both] flex-col gap-3">
        {/* Sur mobile, le header n'a pas de sous-titre : la consigne est rappelée ici. */}
        <p className="text-sm text-shell-muted lg:hidden">{t("subtitle.new")}</p>
        <CollapsibleSection id="home-offer" title={t("programs.offer")}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {home.programs.map((offer) => (
              <ProgramOfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        </CollapsibleSection>
      </div>
    );
  }

  const locale = await getLocale();
  // Heures relatives du fil : calculées à la requête.
  await io();
  const now = new Date();
  const tz = learnerTimeZone(home);
  const feed: FeedView[] = home.feed.map((item) => {
    const time = formatRelative(item.at, now, locale, tz);
    return item.kind === "chat"
      ? {
          kind: "chat",
          id: item.id,
          href: `/apprenant/chats/${encodeURIComponent(item.channelId)}#m-${encodeURIComponent(item.id)}`,
          author: item.author.name,
          initials: item.author.initials,
          admin: item.author.role === "admin",
          channelName: item.channelName,
          text: item.text,
          time,
          unread: item.unread,
        }
      : {
          kind: "notification",
          id: item.id,
          href: item.href,
          source: item.source,
          text: item.text,
          time,
          unread: item.unread,
        };
  });

  return (
    <div className="flex animate-[rise_0.45s_ease_both] flex-col gap-6.5">
      <CollapsibleSection id="home-next" title={t("next.title")}>
        <NextSessionCard session={home.nextSession} />
      </CollapsibleSection>

      <CollapsibleSection id="home-programs" title={t("programs.mine")}>
        <EnrollmentsTable rows={home.enrollments} />
      </CollapsibleSection>

      {feed.length > 0 ? (
        <CollapsibleSection
          id="home-feed"
          title={t("feed.title")}
          badge={
            home.feedUnread > 0 ? (
              <span className="inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-navy px-1.5 text-xs font-bold text-white">
                <span aria-hidden="true">{home.feedUnread}</span>
                <span className="sr-only">{t("feed.unreadCount", { count: home.feedUnread })}</span>
              </span>
            ) : null
          }
          action={
            <>
              <Link href="/apprenant/chats" className={`${buttonOutlineSmall} max-lg:hidden`}>
                {t("feed.all")}
              </Link>
              <Link href="/apprenant/chats" className={`${buttonLink} lg:hidden`}>
                {t("feed.allShort")}
              </Link>
            </>
          }
        >
          <AnnouncementsFeed
            items={feed}
            labels={{ notification: t("feed.notification"), unread: t("feed.unread") }}
          />
        </CollapsibleSection>
      ) : null}
    </div>
  );
}
