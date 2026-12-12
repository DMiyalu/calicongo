import { mergeMessages } from "@/lib/chats";
import type { Message, Reaction, ThreadSummary } from "@/server/learner/chat-types";

/**
 * État CLIENT d'une conversation (pur, testé) : messages du fil principal, fil de
 * discussion ouvert, envois optimistes (en cours, confirmés, échoués).
 */

export interface Draft {
  text: string;
  attachmentIds: string[];
}

export type UiMessage = Message & {
  /** Envoi optimiste : identifiant client, statut et brouillon (pour « Réessayer »). */
  clientId?: string | undefined;
  status?: "pending" | "failed" | undefined;
  draft?: Draft | undefined;
};

export interface ThreadState {
  parentId: string;
  parent: UiMessage | null;
  replies: UiMessage[];
  loading: boolean;
}

export interface ConversationState {
  messages: UiMessage[];
  hasMore: boolean;
  loadingOlder: boolean;
  thread: ThreadState | null;
}

export type ConversationAction =
  | { type: "older/start" }
  | { type: "older/done"; messages: Message[]; hasMore: boolean }
  | { type: "older/fail" }
  /** Message reçu (temps réel) ou confirmé (action) : remplace l'envoi optimiste. */
  | { type: "upsert"; message: Message; clientId?: string | undefined }
  | { type: "pending"; message: UiMessage }
  | { type: "failed"; clientId: string }
  | { type: "discard"; clientId: string }
  | { type: "reactions"; messageId: string; reactions: Reaction[] }
  | { type: "thread/summary"; messageId: string; thread: ThreadSummary }
  | { type: "thread/open"; parentId: string }
  | { type: "thread/loaded"; parent: Message; replies: Message[] }
  | { type: "thread/fail"; parentId: string }
  | { type: "thread/close" };

export function initialConversation(
  messages: Message[],
  hasMore: boolean,
  thread: { parent: Message; replies: Message[] } | null = null,
): ConversationState {
  return {
    messages,
    hasMore,
    loadingOlder: false,
    thread: thread
      ? {
          parentId: thread.parent.id,
          parent: thread.parent,
          replies: thread.replies,
          loading: false,
        }
      : null,
  };
}

/** Retire l'envoi optimiste `clientId` et toute version de `message`, puis l'insère. */
function upsertInto(list: UiMessage[], message: Message, clientId?: string): UiMessage[] {
  const rest = list.filter((m) => m.id !== message.id && (!clientId || m.clientId !== clientId));
  return mergeMessages(rest, [message]);
}

function mapAll(state: ConversationState, update: (m: UiMessage) => UiMessage): ConversationState {
  const thread = state.thread
    ? {
        ...state.thread,
        parent: state.thread.parent ? update(state.thread.parent) : null,
        replies: state.thread.replies.map(update),
      }
    : null;
  return { ...state, messages: state.messages.map(update), thread };
}

function inThread(state: ConversationState, parentId: string | null): boolean {
  return !!parentId && state.thread?.parentId === parentId;
}

export function conversationReducer(
  state: ConversationState,
  action: ConversationAction,
): ConversationState {
  switch (action.type) {
    case "older/start":
      return { ...state, loadingOlder: true };
    case "older/done":
      return {
        ...state,
        loadingOlder: false,
        hasMore: action.hasMore,
        messages: mergeMessages(state.messages, action.messages),
      };
    case "older/fail":
      return { ...state, loadingOlder: false };

    case "upsert": {
      const { message, clientId } = action;
      if (!message.parentId) {
        return { ...state, messages: upsertInto(state.messages, message, clientId) };
      }
      if (!state.thread || !inThread(state, message.parentId)) return state;
      return {
        ...state,
        thread: { ...state.thread, replies: upsertInto(state.thread.replies, message, clientId) },
      };
    }
    case "pending": {
      const { message } = action;
      if (!message.parentId) {
        return { ...state, messages: [...state.messages, message] };
      }
      if (!state.thread || !inThread(state, message.parentId)) return state;
      return { ...state, thread: { ...state.thread, replies: [...state.thread.replies, message] } };
    }
    case "failed":
      return mapAll(state, (m) =>
        m.clientId === action.clientId ? { ...m, status: "failed" } : m,
      );
    case "discard": {
      const keep = (m: UiMessage) => m.clientId !== action.clientId || !m.status;
      return {
        ...state,
        messages: state.messages.filter(keep),
        thread: state.thread
          ? { ...state.thread, replies: state.thread.replies.filter(keep) }
          : null,
      };
    }

    case "reactions":
      return mapAll(state, (m) =>
        m.id === action.messageId ? { ...m, reactions: action.reactions } : m,
      );
    case "thread/summary":
      return mapAll(state, (m) =>
        m.id === action.messageId ? { ...m, thread: action.thread } : m,
      );

    case "thread/open":
      if (state.thread?.parentId === action.parentId) return state;
      return {
        ...state,
        thread: {
          parentId: action.parentId,
          parent: state.messages.find((m) => m.id === action.parentId) ?? null,
          replies: [],
          loading: true,
        },
      };
    case "thread/loaded":
      if (state.thread?.parentId !== action.parent.id) return state;
      return {
        ...state,
        thread: {
          ...state.thread,
          parent: action.parent,
          // Garde les envois optimistes partis pendant le chargement.
          replies: mergeMessages(
            state.thread.replies.filter((m) => m.status),
            action.replies,
          ),
          loading: false,
        },
      };
    case "thread/fail":
      return state.thread?.parentId === action.parentId ? { ...state, thread: null } : state;
    case "thread/close":
      return { ...state, thread: null };
  }
}

/** Dernier message confirmé du fil principal (pour « lu jusqu'ici »). */
export function lastConfirmedId(messages: readonly UiMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message && !message.status) return message.id;
  }
  return null;
}

/** Bascule locale de ma réaction (affichage optimiste avant la réponse du serveur). */
export function toggleReactionLocal(reactions: readonly Reaction[], emoji: string): Reaction[] {
  const current = reactions.find((r) => r.emoji === emoji);
  if (!current) return [...reactions, { emoji, count: 1, mine: true }];
  return reactions
    .map((r) =>
      r.emoji === emoji ? { ...r, mine: !r.mine, count: r.count + (r.mine ? -1 : 1) } : r,
    )
    .filter((r) => r.count > 0);
}
