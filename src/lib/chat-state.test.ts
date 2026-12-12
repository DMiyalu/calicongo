import { describe, expect, it } from "vitest";
import type { Message } from "@/server/learner/chat-types";
import {
  conversationReducer,
  initialConversation,
  lastConfirmedId,
  toggleReactionLocal,
  type UiMessage,
} from "./chat-state";

const message = (id: string, at: string, over: Partial<Message> = {}): Message => ({
  id,
  channelId: "ch",
  parentId: null,
  type: "user",
  author: { id: "u", name: "U", initials: "U", role: "learner", isMe: false },
  text: id,
  attachments: [],
  reactions: [],
  thread: null,
  createdAt: at,
  editedAt: null,
  ...over,
});

const pending = (clientId: string, at: string, parentId: string | null = null): UiMessage => ({
  ...message(clientId, at, { parentId }),
  clientId,
  status: "pending",
});

describe("conversationReducer", () => {
  const base = initialConversation([message("a", "1"), message("b", "2")], true);

  it("envoi optimiste : en cours, puis remplacé par le message du serveur", () => {
    let state = conversationReducer(base, { type: "pending", message: pending("c-1", "3") });
    expect(state.messages.at(-1)).toMatchObject({ id: "c-1", status: "pending" });
    state = conversationReducer(state, {
      type: "upsert",
      message: message("m-1", "3"),
      clientId: "c-1",
    });
    expect(state.messages.map((m) => m.id)).toEqual(["a", "b", "m-1"]);
    // Le temps réel renvoie le même message : pas de doublon.
    state = conversationReducer(state, {
      type: "upsert",
      message: message("m-1", "3"),
      clientId: "c-1",
    });
    expect(state.messages).toHaveLength(3);
  });

  it("échec : marqué, puis retiré pour « Réessayer »", () => {
    let state = conversationReducer(base, { type: "pending", message: pending("c-2", "3") });
    state = conversationReducer(state, { type: "failed", clientId: "c-2" });
    expect(state.messages.at(-1)?.status).toBe("failed");
    expect(lastConfirmedId(state.messages)).toBe("b");
    state = conversationReducer(state, { type: "discard", clientId: "c-2" });
    expect(state.messages.map((m) => m.id)).toEqual(["a", "b"]);
  });

  it("messages plus anciens ajoutés en haut", () => {
    let state = conversationReducer(base, { type: "older/start" });
    expect(state.loadingOlder).toBe(true);
    state = conversationReducer(state, {
      type: "older/done",
      messages: [message("z", "0")],
      hasMore: false,
    });
    expect(state).toMatchObject({ loadingOlder: false, hasMore: false });
    expect(state.messages.map((m) => m.id)).toEqual(["z", "a", "b"]);
    expect(conversationReducer(base, { type: "older/fail" }).loadingOlder).toBe(false);
  });

  it("fil : ouverture, chargement, réponses et résumé", () => {
    let state = conversationReducer(base, { type: "thread/open", parentId: "a" });
    expect(state.thread).toMatchObject({ parentId: "a", loading: true, parent: { id: "a" } });
    expect(conversationReducer(state, { type: "thread/open", parentId: "a" })).toBe(state);
    state = conversationReducer(state, { type: "pending", message: pending("c-3", "5", "a") });
    state = conversationReducer(state, {
      type: "thread/loaded",
      parent: message("a", "1"),
      replies: [message("r1", "4", { parentId: "a" })],
    });
    expect(state.thread?.replies.map((m) => m.id)).toEqual(["r1", "c-3"]);
    state = conversationReducer(state, {
      type: "upsert",
      message: message("r2", "5", { parentId: "a" }),
      clientId: "c-3",
    });
    expect(state.thread?.replies.map((m) => m.id)).toEqual(["r1", "r2"]);
    // Une réponse d'un autre fil n'est pas affichée ici.
    expect(
      conversationReducer(state, { type: "upsert", message: message("x", "6", { parentId: "b" }) }),
    ).toBe(state);
    const thread = { replyCount: 2, lastReplyAt: "5", participants: [] };
    state = conversationReducer(state, { type: "thread/summary", messageId: "a", thread });
    expect(state.messages[0]?.thread).toEqual(thread);
    expect(state.thread?.parent?.thread).toEqual(thread);
    // Chargement d'un autre fil arrivé trop tard : ignoré.
    expect(
      conversationReducer(state, { type: "thread/loaded", parent: message("b", "2"), replies: [] }),
    ).toBe(state);
    expect(conversationReducer(state, { type: "thread/fail", parentId: "b" })).toBe(state);
    expect(conversationReducer(state, { type: "thread/fail", parentId: "a" }).thread).toBeNull();
    expect(conversationReducer(state, { type: "thread/close" }).thread).toBeNull();
  });

  it("réactions mises à jour partout", () => {
    const reactions = [{ emoji: "👍", count: 2, mine: true }];
    const state = conversationReducer(base, { type: "reactions", messageId: "b", reactions });
    expect(state.messages[1]?.reactions).toEqual(reactions);
    expect(state.messages[0]?.reactions).toEqual([]);
  });
});

describe("toggleReactionLocal", () => {
  it("ajoute, retire et crée une réaction", () => {
    const start = [{ emoji: "👍", count: 2, mine: false }];
    const added = toggleReactionLocal(start, "👍");
    expect(added).toEqual([{ emoji: "👍", count: 3, mine: true }]);
    expect(toggleReactionLocal(added, "👍")).toEqual(start);
    expect(toggleReactionLocal([{ emoji: "❤️", count: 1, mine: true }], "❤️")).toEqual([]);
    expect(toggleReactionLocal([], "🎉")).toEqual([{ emoji: "🎉", count: 1, mine: true }]);
  });
});
