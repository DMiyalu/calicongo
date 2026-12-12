import { beforeEach, describe, expect, it } from "vitest";
import { permissionsFor } from "@/config/chat";
import { cleanFileName, createChatService } from "./chat-service";
import type { ChatEvent } from "./chat-types";
import { demoChatSource, resetDemoChats } from "./chats.mock";

const LEARNER = "learner-1";
let user: string | null = LEARNER;
const service = createChatService(() => Promise.resolve(user), demoChatSource());

const pdf = new TextEncoder().encode("%PDF-1.4 test");
const upload = (
  over: Partial<{ name: string; type: string; size: number; bytes: Uint8Array }> = {},
) => {
  const bytes = over.bytes ?? pdf;
  return {
    name: over.name ?? "devoir.pdf",
    type: over.type ?? "application/pdf",
    size: over.size ?? bytes.byteLength,
    bytes: () => Promise.resolve(bytes),
  };
};

beforeEach(() => {
  resetDemoChats();
  user = LEARNER;
});

describe("permissionsFor", () => {
  it("#général : l'apprenant réagit seulement ; l'administration publie", () => {
    expect(permissionsFor("general", "active", "learner")).toEqual({
      canPost: false,
      canReply: false,
      canReact: true,
      canAttach: false,
    });
    expect(permissionsFor("general", "active", "admin").canPost).toBe(true);
  });

  it("canal de classe actif ou suspendu : tout ; archivé : rien", () => {
    expect(Object.values(permissionsFor("class", "active", "learner")).every(Boolean)).toBe(true);
    expect(Object.values(permissionsFor("class", "suspended", "learner")).every(Boolean)).toBe(
      true,
    );
    expect(Object.values(permissionsFor("class", "archived", "trainer")).some(Boolean)).toBe(false);
  });
});

describe("service des Chats : session et appartenance", () => {
  it("sans session : rien", async () => {
    user = null;
    expect(await service.listChannels()).toEqual([]);
    expect(await service.getChannel("general")).toBeNull();
    expect(await service.me()).toBeNull();
    expect(await service.listMessages("ch-c3b")).toEqual({ ok: false, error: "unauthorized" });
    expect(await service.postMessage("ch-c3b", { text: "x" })).toEqual({
      ok: false,
      error: "unauthorized",
    });
    expect(await service.toggleReaction("m-c3b-support", "👍")).toEqual({
      ok: false,
      error: "unauthorized",
    });
  });

  it("canaux de l'apprenant, avec les droits calculés par le serveur", async () => {
    const channels = await service.listChannels();
    expect(channels.map((c) => c.slug)).toEqual([
      "general",
      "classic-level-3-boston",
      "powerenglish-level-2-houston",
      "classic-foundation-sanpedro",
    ]);
    const bySlug = Object.fromEntries(channels.map((c) => [c.slug, c]));
    expect(bySlug.general?.permissions.canPost).toBe(false);
    expect(bySlug["classic-level-3-boston"]?.permissions.canAttach).toBe(true);
    expect(bySlug["classic-foundation-sanpedro"]?.permissions.canReact).toBe(false);
    expect(bySlug.general?.unreadCount).toBe(1);
    expect(bySlug["classic-level-3-boston"]?.unreadCount).toBe(2);
  });

  it("canal inconnu ou dont l'apprenant n'est pas membre : introuvable", async () => {
    expect(await service.getChannel("autre-canal")).toBeNull();
    expect(await service.listMessages("ch-inconnu")).toEqual({ ok: false, error: "not_found" });
    expect(await service.listMembers("ch-inconnu")).toEqual({ ok: false, error: "not_found" });
    expect(await service.markRead("ch-inconnu", "x")).toEqual({ ok: false, error: "not_found" });
  });

  it("canal ouvert : description, épinglés, messages et fil", async () => {
    const channel = await service.getChannel("classic-level-3-boston");
    expect(channel?.pinned.map((m) => m.id)).toEqual(["m-c3b-support"]);
    const page = await service.listMessages("ch-c3b", { limit: 3 });
    expect(page.ok && page.data.messages.map((m) => m.id)).toEqual([
      "m-c3b-salle",
      "msg-classe-3b-quiz",
      "m-c3b-exemple",
    ]);
    expect(page.ok && page.data.hasMore).toBe(true);
    const older = await service.listMessages("ch-c3b", { before: "m-c3b-salle", limit: 50 });
    expect(older.ok && older.data).toMatchObject({ hasMore: false });
    const thread = await service.listThread("m-c3b-quiz-question");
    expect(thread.ok && thread.data.replies).toHaveLength(3);
    // Une réponse n'a pas de fil.
    expect(await service.listThread("m-c3b-thread-1")).toEqual({ ok: false, error: "not_found" });
    const members = await service.listMembers("ch-c3b");
    expect(members.ok && members.data.total).toBe(19);
    expect(members.ok && members.data.members[0]?.role).toBe("trainer");
  });
});

describe("service des Chats : droits à chaque action", () => {
  it("#général : publier et répondre refusés, réagir permis", async () => {
    expect(await service.postMessage("ch-general", { text: "Bonjour" })).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(
      await service.postMessage("ch-general", { text: "Merci", parentId: "msg-general-fermeture" }),
    ).toEqual({ ok: false, error: "forbidden" });
    const reacted = await service.toggleReaction("msg-general-fermeture", "🎉");
    expect(reacted.ok && reacted.data.find((r) => r.emoji === "🎉")).toEqual({
      emoji: "🎉",
      count: 1,
      mine: true,
    });
  });

  it("canal archivé : lecture seule, sans réactions", async () => {
    expect(await service.postMessage("ch-cf", { text: "x" })).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await service.toggleReaction("m-cf-bravo", "👍")).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await service.uploadAttachment("classic-foundation-sanpedro", upload())).toEqual({
      ok: false,
      error: "forbidden",
    });
  });

  it("canal de classe : publier, répondre en fil, réagir", async () => {
    const posted = await service.postMessage("ch-c3b", {
      text: "  **Bonsoir** à tous  ",
      clientId: "c-1",
    });
    expect(posted.ok && posted.data.message).toMatchObject({
      text: "**Bonsoir** à tous",
      author: { isMe: true },
    });
    const reply = await service.postMessage("ch-c3b", {
      text: "Moi aussi",
      parentId: "m-c3b-quiz-question",
    });
    expect(reply.ok && reply.data.thread?.replyCount).toBe(4);
    // On ne répond pas à une réponse, ni à un message d'un autre canal.
    expect(await service.postMessage("ch-c3b", { text: "x", parentId: "m-c3b-thread-1" })).toEqual({
      ok: false,
      error: "not_found",
    });
    expect(
      await service.postMessage("ch-c3b", { text: "x", parentId: "msg-general-fermeture" }),
    ).toEqual({ ok: false, error: "not_found" });
  });

  it("messages vides, trop longs, réaction inconnue, message système", async () => {
    expect(await service.postMessage("ch-c3b", { text: "   " })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await service.postMessage("ch-c3b", { text: "x".repeat(4001) })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await service.toggleReaction("m-c3b-support", "💩")).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await service.toggleReaction("m-c3b-salle", "👍")).toEqual({
      ok: false,
      error: "forbidden",
    });
  });

  it("lu : met à jour le compteur ; refuse un message d'un autre canal", async () => {
    expect(await service.markRead("ch-c3b", "m-c3b-exemple")).toEqual({
      ok: true,
      data: { unreadCount: 0 },
    });
    expect(await service.markRead("ch-c3b", "msg-general-fermeture")).toEqual({
      ok: false,
      error: "not_found",
    });
  });
});

describe("service des Chats : pièces jointes", () => {
  it("envoi accepté, puis cité dans un message, puis téléchargeable", async () => {
    const saved = await service.uploadAttachment(
      "classic-level-3-boston",
      upload({ name: "../../x/devoir.pdf" }),
    );
    if (!saved.ok) throw new Error(saved.error);
    expect(saved.data).toMatchObject({ name: "devoir.pdf", mimeType: "application/pdf" });
    expect(saved.data.url).toBe(
      `/apprenant/chats/classic-level-3-boston/pieces-jointes/${saved.data.id}`,
    );
    const posted = await service.postMessage("ch-c3b", {
      text: "",
      attachmentIds: [saved.data.id],
    });
    expect(posted.ok && posted.data.message.attachments).toHaveLength(1);
    // Une pièce jointe ne sert qu'une fois.
    expect(
      await service.postMessage("ch-c3b", { text: "encore", attachmentIds: [saved.data.id] }),
    ).toEqual({ ok: false, error: "forbidden" });
    const file = await service.getAttachment("classic-level-3-boston", saved.data.id);
    expect(file.ok && file.data.meta.name).toBe("devoir.pdf");
  });

  it("trop gros (413), mauvais type (415), contenu déguisé (415)", async () => {
    const slug = "classic-level-3-boston";
    expect(await service.uploadAttachment(slug, upload({ size: 11 * 1024 * 1024 }))).toEqual({
      ok: false,
      error: "too_large",
    });
    expect(await service.uploadAttachment(slug, upload({ type: "application/zip" }))).toEqual({
      ok: false,
      error: "bad_type",
    });
    expect(
      await service.uploadAttachment(slug, upload({ bytes: new Uint8Array([0x4d, 0x5a, 0, 0]) })),
    ).toEqual({ ok: false, error: "bad_type" });
    expect(await service.uploadAttachment(slug, upload({ size: 0 }))).toEqual({
      ok: false,
      error: "invalid",
    });
  });

  it("téléchargement : membre du canal ET pièce jointe de ce canal", async () => {
    expect((await service.getAttachment("classic-level-3-boston", "a-unit6")).ok).toBe(true);
    expect(await service.getAttachment("general", "a-unit6")).toEqual({
      ok: false,
      error: "not_found",
    });
    expect(await service.getAttachment("autre", "a-unit6")).toEqual({
      ok: false,
      error: "not_found",
    });
    user = null;
    expect(await service.getAttachment("classic-level-3-boston", "a-unit6")).toEqual({
      ok: false,
      error: "unauthorized",
    });
  });

  it("pièce jointe d'un autre : ni citée, ni téléchargée avant envoi", async () => {
    const saved = await service.uploadAttachment("classic-level-3-boston", upload());
    if (!saved.ok) throw new Error(saved.error);
    user = "learner-2";
    expect(
      await service.postMessage("ch-c3b", { text: "x", attachmentIds: [saved.data.id] }),
    ).toEqual({ ok: false, error: "forbidden" });
    expect(await service.getAttachment("classic-level-3-boston", saved.data.id)).toEqual({
      ok: false,
      error: "not_found",
    });
  });

  it("nom de fichier nettoyé", () => {
    expect(cleanFileName("C:\\Users\\a\\rapport.docx")).toBe("rapport.docx");
    expect(cleanFileName("\u0000")).toBe("fichier");
  });
});

describe("service des Chats : temps réel", () => {
  it("événements des canaux de l'apprenant, projetés pour lui", async () => {
    const controller = new AbortController();
    const result = await service.events(controller.signal);
    if (!result.ok) throw new Error(result.error);
    const received: ChatEvent[] = [];
    const reading = (async () => {
      for await (const event of result.data) {
        received.push(event);
        if (received.length === 2) controller.abort();
      }
    })();
    // Le générateur s'abonne à sa première lecture.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await service.postMessage("ch-c3b", { text: "Temps réel", clientId: "c-rt" });
    await reading;
    expect(received.map((e) => e.type)).toEqual(["message.created", "unread.updated"]);
    expect(received[0]).toMatchObject({
      type: "message.created",
      clientId: "c-rt",
      channelId: "ch-c3b",
      message: { author: { isMe: true } },
    });
    expect(received[1]).toMatchObject({ type: "unread.updated", unreadCount: 0 });
  });
});
