import type { ChatEvent } from "@/server/learner/chat-types";

/**
 * Transport TEMPS RÉEL des Chats, isolé derrière une interface (PROMPT.md §7) : la
 * conversation ne sait pas d'où viennent les événements.
 * - `createSseRealtime` : Server-Sent Events (route `/[locale]/apprenant/chats/flux`).
 *   Le navigateur se reconnecte seul ; `onStatus('open')` après une coupure permet de
 *   resynchroniser la page (événements manqués pendant la coupure).
 * - `createMemoryRealtime` : implémentation en mémoire (tests, démonstrations isolées).
 */
export type RealtimeStatus = "open" | "reconnecting";

export interface ChatRealtime {
  subscribe(
    channelIds: readonly string[],
    onEvent: (event: ChatEvent) => void,
    onStatus?: (status: RealtimeStatus) => void,
  ): () => void;
}

function isChatEvent(value: unknown): value is ChatEvent {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string" &&
    typeof (value as { channelId?: unknown }).channelId === "string"
  );
}

export function createSseRealtime(url: string): ChatRealtime {
  return {
    subscribe(channelIds, onEvent, onStatus) {
      const allowed = new Set(channelIds);
      const source = new EventSource(url);
      let lost = false;
      source.onmessage = (message: MessageEvent<string>) => {
        let data: unknown;
        try {
          data = JSON.parse(message.data);
        } catch {
          return;
        }
        if (isChatEvent(data) && allowed.has(data.channelId)) onEvent(data);
      };
      source.onerror = () => {
        if (!lost) onStatus?.("reconnecting");
        lost = true;
      };
      source.onopen = () => {
        if (lost) onStatus?.("open");
        lost = false;
      };
      return () => source.close();
    },
  };
}

export function createMemoryRealtime(): ChatRealtime & { emit(event: ChatEvent): void } {
  const subscribers = new Set<{ allowed: Set<string>; onEvent: (event: ChatEvent) => void }>();
  return {
    subscribe(channelIds, onEvent) {
      const entry = { allowed: new Set(channelIds), onEvent };
      subscribers.add(entry);
      return () => subscribers.delete(entry);
    },
    emit(event) {
      for (const { allowed, onEvent } of subscribers) {
        if (allowed.has(event.channelId)) onEvent(event);
      }
    },
  };
}
