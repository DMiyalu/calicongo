import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Conversation } from "@/components/learner/chats/Conversation";
import { getChannel, listMessages, listThread } from "@/server/learner/chats";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/apprenant/chats/[canal]">): Promise<Metadata> {
  const { canal } = await params;
  const t = await getTranslations("meta");
  const ts = await getTranslations("shell");
  const channel = await getChannel(canal);
  const section = channel ? `#${channel.name} · ${ts("nav.chats")}` : ts("nav.chats");
  return { title: t("mycaliSectionTitle", { section }) };
}

/**
 * Conversation d'un canal (`/apprenant/chats/[canal]`), avec le fil `?fil=[messageId]`.
 * Le serveur charge le canal (droits compris), la première page de messages et le fil
 * demandé ; un canal dont l'apprenant n'est pas membre n'existe pas pour lui (404).
 */
export default async function ChannelPage({
  params,
  searchParams,
}: PageProps<"/[locale]/apprenant/chats/[canal]">) {
  const [{ canal }, query] = await Promise.all([params, searchParams]);
  const channel = await getChannel(canal);
  if (!channel) notFound();
  const fil = typeof query.fil === "string" ? query.fil : null;
  const [page, thread] = await Promise.all([
    listMessages(channel.id),
    fil ? listThread(fil) : Promise.resolve(null),
  ]);
  if (!page.ok) notFound();
  const initialThread =
    thread?.ok && thread.data.parent.channelId === channel.id ? thread.data : null;
  return (
    <Conversation
      key={channel.id}
      channel={channel}
      initialPage={page.data}
      initialThread={initialThread}
    />
  );
}
