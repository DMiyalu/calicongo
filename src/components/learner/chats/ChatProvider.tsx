"use client";

import { useLocale, useTranslations } from "next-intl";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setLiveBadge } from "@/components/shell/live-badges";
import { useRouter } from "@/i18n/navigation";
import { totalUnread } from "@/lib/chats";
import type { ChannelSummary, ChatEvent, Member } from "@/server/learner/chat-types";
import { createSseRealtime, type ChatRealtime } from "./realtime";

type Listener = (event: ChatEvent) => void;

interface ChatContextValue {
  channels: ChannelSummary[];
  me: Member | null;
  /** Heure de référence du serveur (jours « Aujourd'hui » / « Hier »). */
  now: string;
  /** Les événements temps réel, pour la conversation ouverte. */
  onEvent: (listener: Listener) => () => void;
  /** Canal affiché avec son bas visible : ses nouveaux messages ne comptent pas comme non lus. */
  setViewing: (channelId: string | null) => void;
  setUnread: (channelId: string, unreadCount: number, lastReadMessageId?: string) => void;
  reconnecting: boolean;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function useChats(): ChatContextValue {
  const value = use(ChatContext);
  if (!value) throw new Error("useChats() hors de <ChatProvider>");
  return value;
}

/**
 * État client des Chats, monté par le layout de la rubrique : canaux (compteurs et
 * derniers messages en direct), abonnement temps réel unique, et badge « Chats » de la
 * navigation (somme des non-lus).
 */
export function ChatProvider({
  initialChannels,
  me,
  now,
  realtime,
  children,
}: {
  initialChannels: ChannelSummary[];
  me: Member | null;
  now: string;
  /** Transport injectable (tests) ; SSE par défaut. */
  realtime?: ChatRealtime;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("chats");
  const [channels, setChannels] = useState(initialChannels);
  const [reconnecting, setReconnecting] = useState(false);
  const listeners = useRef(new Set<Listener>());
  const viewing = useRef<string | null>(null);

  // Données fraîches du serveur (router.refresh, navigation) : elles remplacent l'état local.
  const [previousInitial, setPreviousInitial] = useState(initialChannels);
  if (previousInitial !== initialChannels) {
    setPreviousInitial(initialChannels);
    setChannels(initialChannels);
  }

  const setUnread = useCallback(
    (channelId: string, unreadCount: number, lastReadMessageId?: string) => {
      setChannels((list) =>
        list.map((c) =>
          c.id === channelId
            ? { ...c, unreadCount, lastReadMessageId: lastReadMessageId ?? c.lastReadMessageId }
            : c,
        ),
      );
    },
    [],
  );

  const channelIds = useMemo(() => initialChannels.map((c) => c.id).join(","), [initialChannels]);

  useEffect(() => {
    const transport = realtime ?? createSseRealtime(`/${locale}/apprenant/chats/flux`);
    return transport.subscribe(
      channelIds.split(",").filter(Boolean),
      (event) => {
        if (event.type === "message.created" && !event.message.parentId) {
          const { message } = event;
          const mine = message.author?.isMe ?? false;
          setChannels((list) =>
            list.map((c) =>
              c.id === event.channelId
                ? {
                    ...c,
                    lastMessage: {
                      authorName: message.author?.name ?? "",
                      text: message.text,
                      createdAt: message.createdAt,
                    },
                    unreadCount:
                      mine || viewing.current === c.id ? c.unreadCount : c.unreadCount + 1,
                  }
                : c,
            ),
          );
        } else if (event.type === "unread.updated") {
          setUnread(event.channelId, event.unreadCount, event.lastReadMessageId);
        } else if (event.type === "channel.updated") {
          setChannels((list) => list.map((c) => (c.id === event.channelId ? event.channel : c)));
        }
        for (const listener of listeners.current) listener(event);
      },
      (status) => {
        setReconnecting(status === "reconnecting");
        // Reconnecté : les événements manqués pendant la coupure sont relus par le serveur.
        if (status === "open") router.refresh();
      },
    );
  }, [channelIds, locale, realtime, router, setUnread]);

  const total = totalUnread(channels);
  useEffect(() => {
    setLiveBadge("chats", { count: total, label: t("unread", { count: total }) });
  }, [t, total]);

  const onEvent = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const setViewing = useCallback((channelId: string | null) => {
    viewing.current = channelId;
  }, []);

  const value = useMemo<ChatContextValue>(
    () => ({ channels, me, now, reconnecting, setUnread, onEvent, setViewing }),
    [channels, me, now, reconnecting, setUnread, onEvent, setViewing],
  );

  return <ChatContext value={value}>{children}</ChatContext>;
}
