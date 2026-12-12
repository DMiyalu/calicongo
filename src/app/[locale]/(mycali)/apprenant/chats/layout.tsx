import { io } from "next/cache";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Suspense } from "react";
import { ChannelList } from "@/components/learner/chats/ChannelList";
import { ChatProvider } from "@/components/learner/chats/ChatProvider";
import { ChatsSkeleton } from "@/components/learner/chats/ChatsSkeleton";
import { getChatIdentity, listChannels } from "@/server/learner/chats";

/**
 * Rubrique Chats : une carte de hauteur fixe sur ordinateur (canaux | conversation | fil),
 * des écrans successifs sur mobile (liste → conversation → fil). Les canaux et
 * l'abonnement temps réel vivent ici : ils persistent d'un canal à l'autre.
 */
export default function ChatsLayout({ children }: LayoutProps<"/[locale]/apprenant/chats">) {
  return (
    <Suspense fallback={<ChatsSkeleton />}>
      <ChatsFrame>{children}</ChatsFrame>
    </Suspense>
  );
}

async function ChatsFrame({ children }: { children: React.ReactNode }) {
  const [channels, me, messages] = await Promise.all([
    listChannels(),
    getChatIdentity(),
    getMessages(),
  ]);
  // Référence « Aujourd'hui / Hier » : l'heure de la requête.
  await io();
  const now = new Date().toISOString();
  return (
    <NextIntlClientProvider messages={{ chats: messages.chats, role: messages.role }}>
      <ChatProvider initialChannels={channels} me={me} now={now}>
        <div className="flex bg-surface lg:-mb-9 lg:h-[calc(100dvh-67px-40px)] lg:min-h-140 lg:overflow-hidden lg:rounded-shell-card lg:border lg:border-shell-line">
          <ChannelList variant="desktop" className="hidden lg:flex" />
          <div className="flex min-w-0 flex-1">{children}</div>
        </div>
      </ChatProvider>
    </NextIntlClientProvider>
  );
}
