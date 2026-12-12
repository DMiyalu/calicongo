"use client";

import { Lock, Megaphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { MARK_READ_DELAY_MS } from "@/config/chat";
import {
  loadOlderAction,
  loadThreadAction,
  markReadAction,
  postMessageAction,
  toggleReactionAction,
} from "@/lib/actions/chats";
import {
  conversationReducer,
  initialConversation,
  lastConfirmedId,
  toggleReactionLocal,
  type UiMessage,
} from "@/lib/chat-state";
import { firstUnreadId, plainText } from "@/lib/chats";
import type { Attachment, ChannelDetail, Message, MessagePage } from "@/server/learner/chat-types";
import { useChats } from "./ChatProvider";
import { Composer } from "./Composer";
import { ConversationHeader } from "./ConversationHeader";
import type { MessageActions } from "./MessageItem";
import { flash, MessageList } from "./MessageList";
import { ThreadPanel } from "./ThreadPanel";

type Draft = { text: string; attachments: Attachment[] };

function fold(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Change `?fil=` sans recharger la page (l'historique natif met à jour useSearchParams). */
function setThreadParam(messageId: string | null) {
  const url = new URL(window.location.href);
  if (messageId) url.searchParams.set("fil", messageId);
  else url.searchParams.delete("fil");
  url.hash = "";
  window.history.pushState(null, "", url);
}

/**
 * Conversation d'un canal (client) : en-tête, messages, zone d'écriture, fil de
 * discussion. Envoi optimiste, temps réel (via ChatProvider), « lu » quand le bas est
 * visible et l'onglet actif. Sur mobile, elle couvre l'écran (la barre d'onglets est
 * remplacée par la zone d'écriture).
 */
export function Conversation({
  channel,
  initialPage,
  initialThread,
}: {
  channel: ChannelDetail;
  initialPage: MessagePage;
  initialThread: { parent: Message; replies: Message[] } | null;
}) {
  const t = useTranslations("chats");
  const { me, now, onEvent, setUnread, setViewing, reconnecting } = useChats();
  const [state, dispatch] = useReducer(conversationReducer, null, () =>
    initialConversation(initialPage.messages, initialPage.hasMore, initialThread),
  );
  // La ligne « Nouveaux messages » reste en place jusqu'au changement de canal.
  const [newLineBefore] = useState(() =>
    firstUnreadId(initialPage.messages, channel.lastReadMessageId),
  );
  const [search, setSearch] = useState<string | null>(null);
  const [atBottom, setAtBottom] = useState(false);
  const [actionError, setActionError] = useState(false);
  const opener = useRef<string | null>(null);
  const readSent = useRef(channel.lastReadMessageId);
  const fil = useSearchParams().get("fil");

  /* --- Temps réel ------------------------------------------------------------------ */
  useEffect(
    () =>
      onEvent((event) => {
        if (event.channelId !== channel.id) return;
        if (event.type === "message.created") {
          dispatch({ type: "upsert", message: event.message, clientId: event.clientId });
        } else if (event.type === "message.updated") {
          dispatch({ type: "upsert", message: event.message });
        } else if (event.type === "reaction.updated") {
          dispatch({ type: "reactions", messageId: event.messageId, reactions: event.reactions });
        } else if (event.type === "thread.updated") {
          dispatch({ type: "thread/summary", messageId: event.messageId, thread: event.thread });
        }
      }),
    [channel.id, onEvent],
  );

  /* --- Fil de discussion (?fil=) ----------------------------------------------------- */
  const openThreadId = state.thread?.parentId ?? null;
  useEffect(() => {
    if (!fil) {
      if (openThreadId) dispatch({ type: "thread/close" });
      return;
    }
    if (openThreadId === fil) return;
    dispatch({ type: "thread/open", parentId: fil });
    // Pas d'annulation ici : le réducteur ignore la réponse d'un fil qui n'est plus ouvert.
    void loadThreadAction(fil).then((res) => {
      if (res.ok && res.data.parent.channelId === channel.id) {
        dispatch({ type: "thread/loaded", parent: res.data.parent, replies: res.data.replies });
      } else {
        dispatch({ type: "thread/fail", parentId: fil });
        if (new URL(window.location.href).searchParams.get("fil") === fil) setThreadParam(null);
      }
    });
  }, [fil, openThreadId, channel.id]);

  function openThread(messageId: string) {
    opener.current = messageId;
    setThreadParam(messageId);
  }

  function closeThread() {
    const id = opener.current ?? fil;
    setThreadParam(null);
    // Le focus revient au lien « n réponses » (ou au message s'il n'a pas encore de fil).
    requestAnimationFrame(() => {
      const target =
        (id && document.getElementById(`thread-link-${id}`)) ||
        (id && document.getElementById(`m-${id}`));
      if (target instanceof HTMLElement) {
        if (!target.hasAttribute("tabindex") && target.tagName === "ARTICLE") target.tabIndex = -1;
        target.focus();
      }
    });
  }

  /* --- Lu ----------------------------------------------------------------------------- */
  const lastId = lastConfirmedId(state.messages);
  useEffect(() => {
    const viewing = () => atBottom && document.visibilityState === "visible";
    setViewing(viewing() ? channel.id : null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      setViewing(viewing() ? channel.id : null);
      if (!viewing() || !lastId || lastId === readSent.current) return;
      timer = setTimeout(() => {
        if (!viewing() || lastId === readSent.current) return;
        readSent.current = lastId;
        void markReadAction(channel.id, lastId).then((res) => {
          if (res.ok) setUnread(channel.id, res.data.unreadCount, lastId);
        });
      }, MARK_READ_DELAY_MS);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [atBottom, lastId, channel.id, setUnread, setViewing]);

  useEffect(() => () => setViewing(null), [setViewing]);

  /* --- Envoi optimiste ----------------------------------------------------------------- */
  async function deliver(clientId: string, draft: Draft, parentId: string | null) {
    try {
      const res = await postMessageAction({
        channelId: channel.id,
        text: draft.text,
        parentId,
        attachmentIds: draft.attachments.map((a) => a.id),
        clientId,
      });
      if (!res.ok) throw new Error(res.error);
      dispatch({ type: "upsert", message: res.data.message, clientId });
      if (parentId && res.data.thread) {
        dispatch({ type: "thread/summary", messageId: parentId, thread: res.data.thread });
      }
      if (!parentId) {
        readSent.current = res.data.message.id;
        setUnread(channel.id, 0, res.data.message.id);
      }
    } catch {
      dispatch({ type: "failed", clientId });
    }
  }

  function send(draft: Draft, parentId: string | null) {
    const clientId = `c-${crypto.randomUUID()}`;
    const message: UiMessage = {
      id: clientId,
      clientId,
      status: "pending",
      draft: { text: draft.text, attachmentIds: draft.attachments.map((a) => a.id) },
      channelId: channel.id,
      parentId,
      type: "user",
      author: me
        ? { ...me, isMe: true }
        : { id: "me", name: "", initials: "", role: "learner", isMe: true },
      text: draft.text,
      attachments: draft.attachments,
      reactions: [],
      thread: null,
      createdAt: new Date().toISOString(),
      editedAt: null,
    };
    dispatch({ type: "pending", message });
    void deliver(clientId, draft, parentId);
  }

  function retry(message: UiMessage) {
    if (!message.clientId) return;
    dispatch({ type: "discard", clientId: message.clientId });
    send({ text: message.text, attachments: message.attachments }, message.parentId);
  }

  /* --- Réactions ----------------------------------------------------------------------- */
  function findMessage(id: string): UiMessage | undefined {
    return (
      state.messages.find((m) => m.id === id) ??
      (state.thread?.parent?.id === id ? state.thread.parent : undefined) ??
      state.thread?.replies.find((m) => m.id === id)
    );
  }

  async function react(messageId: string, emoji: string) {
    const before = findMessage(messageId)?.reactions ?? [];
    dispatch({ type: "reactions", messageId, reactions: toggleReactionLocal(before, emoji) });
    const res = await toggleReactionAction(messageId, emoji);
    if (res.ok) {
      dispatch({ type: "reactions", messageId, reactions: res.data });
    } else {
      dispatch({ type: "reactions", messageId, reactions: before });
      setActionError(true);
    }
  }

  /* --- Messages plus anciens ----------------------------------------------------------- */
  async function loadOlder() {
    const first = state.messages.find((m) => !m.status);
    if (!first) return;
    dispatch({ type: "older/start" });
    const res = await loadOlderAction(channel.id, first.id);
    if (res.ok) dispatch({ type: "older/done", ...res.data });
    else dispatch({ type: "older/fail" });
  }

  function jumpTo(messageId: string) {
    setSearch(null);
    requestAnimationFrame(() => {
      const el = document.getElementById(`m-${messageId}`);
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      flash(el);
    });
  }

  useEffect(() => {
    if (!actionError) return;
    const timer = setTimeout(() => setActionError(false), 4000);
    return () => clearTimeout(timer);
  }, [actionError]);

  const { permissions } = channel;
  const actions: MessageActions = {
    canReact: permissions.canReact,
    canReply: permissions.canReply,
    onReact: (id, emoji) => void react(id, emoji),
    onOpenThread: openThread,
    onRetry: retry,
  };

  const query = search?.trim() ? fold(search.trim()) : null;
  const shown = query
    ? state.messages.filter((m) =>
        fold(`${m.author?.name ?? ""} ${plainText(m.text)}`).includes(query),
      )
    : state.messages;

  const readOnly =
    channel.kind === "general"
      ? t("readOnlyGeneral")
      : channel.state === "archived"
        ? t("readOnlyArchived")
        : t("readOnlySuspended");

  return (
    <div className="flex min-w-0 flex-1 bg-surface max-lg:fixed max-lg:inset-0 max-lg:z-50">
      <section aria-labelledby={`canal-${channel.id}`} className="flex min-w-0 flex-1 flex-col">
        <span id={`canal-${channel.id}`} className="sr-only">
          #{channel.name}
        </span>
        <ConversationHeader
          channel={channel}
          search={search}
          onSearch={setSearch}
          onJumpTo={jumpTo}
        />
        {reconnecting || actionError ? (
          <p
            role="status"
            className="flex-none bg-tag-suspended px-5 py-1.5 text-xs font-medium text-tag-suspended-ink"
          >
            {reconnecting ? t("reconnecting") : t("actionError")}
          </p>
        ) : null}
        {query ? (
          <p role="status" className="sr-only">
            {t("searchResults", { n: shown.length })}
          </p>
        ) : null}
        <MessageList
          messages={shown}
          hasMore={state.hasMore && !query}
          loadingOlder={state.loadingOlder}
          onLoadOlder={() => void loadOlder()}
          timeZone={channel.timeZone}
          now={now}
          newLineBefore={query ? null : newLineBefore}
          channelName={channel.name}
          actions={actions}
          onBottomChange={setAtBottom}
          emptyLabel={query && shown.length === 0 ? t("searchResults", { n: 0 }) : null}
        />
        <div className="flex-none px-3 pt-1 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-5 lg:pb-4">
          {permissions.canPost ? (
            <Composer
              placeholder={t("writeIn", { name: channel.name })}
              channelSlug={channel.slug}
              canAttach={permissions.canAttach}
              onSend={(draft) => send(draft, null)}
            />
          ) : (
            <p className="flex items-center gap-3 rounded-shell-card border border-dashed border-button-line px-4 py-3 text-[13px] text-shell-muted">
              {channel.kind === "general" ? (
                <Megaphone aria-hidden="true" size={16} strokeWidth={1.7} className="flex-none" />
              ) : (
                <Lock aria-hidden="true" size={16} strokeWidth={1.7} className="flex-none" />
              )}
              {readOnly}
            </p>
          )}
        </div>
      </section>
      {state.thread ? (
        <ThreadPanel
          channel={channel}
          thread={state.thread}
          actions={{ ...actions, onOpenThread: undefined }}
          onClose={closeThread}
          onSend={(draft) => {
            if (state.thread) send(draft, state.thread.parentId);
          }}
        />
      ) : null}
    </div>
  );
}
