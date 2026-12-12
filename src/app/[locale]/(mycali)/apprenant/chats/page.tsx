import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ChannelList } from "@/components/learner/chats/ChannelList";
import { ConversationSkeleton } from "@/components/learner/chats/ChatsSkeleton";
import { DesktopRedirect } from "@/components/learner/chats/DesktopRedirect";
import { defaultChannelSlug } from "@/lib/chats";
import { listChannels } from "@/server/learner/chats";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const ts = await getTranslations("shell");
  return { title: t("mycaliSectionTitle", { section: ts("nav.chats") }) };
}

/**
 * /apprenant/chats : la liste des canaux sur mobile ; sur ordinateur, ouverture du premier
 * canal de classe avec des non-lus, sinon #général.
 */
export default async function ChatsPage() {
  const channels = await listChannels();
  return (
    <>
      <ChannelList variant="mobile" className="w-full lg:hidden" />
      <ConversationSkeleton />
      <DesktopRedirect slug={defaultChannelSlug(channels)} />
    </>
  );
}
