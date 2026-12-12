import {
  DIRECT_MESSAGES,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS_PER_MESSAGE,
  MAX_MESSAGE_LENGTH,
  PAGE_SIZE,
  REACTIONS,
  permissionsFor,
} from "@/config/chat";
import { isAcceptedFile, isAcceptedMime } from "@/lib/chats";
import type {
  Attachment,
  ChannelDetail,
  ChannelSummary,
  ChatError,
  ChatEvent,
  ChatResult,
  ChatSource,
  Member,
  MemberList,
  Message,
  MessagePage,
  RawChannel,
  Reaction,
  StoredAttachment,
  ThreadSummary,
} from "./chat-types";

/**
 * Règles SERVEUR des Chats, indépendantes de Next : qui voit quoi, qui peut écrire,
 * répondre, réagir, joindre, télécharger. Chaque fonction revérifie la session, puis
 * l'appartenance au canal, puis les droits (src/config/chat.ts). L'interface ne fait que
 * refléter `permissions` ; elle n'est jamais crue.
 *
 * `currentUser` renvoie l'identifiant de l'apprenant connecté, ou null.
 */

const KINDS: readonly string[] = DIRECT_MESSAGES
  ? ["general", "class", "direct"]
  : ["general", "class"];

/** Statut HTTP de chaque erreur du service (routes protégées). */
export const CHAT_ERROR_STATUS: Record<ChatError, number> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  too_large: 413,
  bad_type: 415,
  invalid: 400,
};

const ok = <T>(data: T): ChatResult<T> => ({ ok: true, data });
const fail = <T>(error: Exclude<ChatResult<T>, { ok: true }>["error"]): ChatResult<T> => ({
  ok: false,
  error,
});

function summary(raw: RawChannel): ChannelSummary {
  const { description: _d, pinnedIds: _p, myRole, ...rest } = raw;
  return { ...rest, permissions: permissionsFor(raw.kind, raw.state, myRole) };
}

/** Nom de fichier sans chemin ni caractère de contrôle, 120 caractères au plus. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const clean = base.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return (clean || "fichier").slice(-120);
}

export interface UploadInput {
  name: string;
  type: string;
  size: number;
  bytes(): Promise<Uint8Array>;
}

export function createChatService(currentUser: () => Promise<string | null>, source: ChatSource) {
  /** Canaux visibles par l'apprenant (jamais de messages privés). */
  async function channelsOf(userId: string): Promise<RawChannel[]> {
    return (await source.channels(userId)).filter((c) => KINDS.includes(c.kind));
  }

  /** Session + appartenance : le canal (avec ses droits) ou une erreur. */
  async function access(
    match: (c: RawChannel) => boolean,
  ): Promise<ChatResult<{ userId: string; raw: RawChannel; channel: ChannelSummary }>> {
    const userId = await currentUser();
    if (!userId) return fail("unauthorized");
    const raw = (await channelsOf(userId)).find(match);
    if (!raw) return fail("not_found");
    return ok({ userId, raw, channel: summary(raw) });
  }

  const byId = (id: string) => (c: RawChannel) => c.id === id;
  const bySlug = (slug: string) => (c: RawChannel) => c.slug === slug;

  /** Message d'un canal dont l'apprenant est membre. */
  async function messageAccess(
    messageId: string,
  ): Promise<ChatResult<{ message: Message; channel: ChannelSummary; userId: string }>> {
    const userId = await currentUser();
    if (!userId) return fail("unauthorized");
    const message = await source.message(userId, messageId);
    if (!message) return fail("not_found");
    const found = await access(byId(message.channelId));
    if (!found.ok) return found;
    return ok({ message, channel: found.data.channel, userId });
  }

  return {
    async me(): Promise<Member | null> {
      const userId = await currentUser();
      return userId ? source.me(userId) : null;
    },

    async listChannels(): Promise<ChannelSummary[]> {
      const userId = await currentUser();
      if (!userId) return [];
      return (await channelsOf(userId)).map(summary);
    },

    async getChannel(slug: string): Promise<ChannelDetail | null> {
      const found = await access(bySlug(slug));
      if (!found.ok) return null;
      const { userId, raw, channel } = found.data;
      const pinned = (
        await Promise.all(raw.pinnedIds.map((id) => source.message(userId, id)))
      ).filter((m): m is Message => !!m && m.channelId === raw.id);
      return { ...channel, description: raw.description, pinned };
    },

    async listMessages(
      channelId: string,
      page: { before?: string | undefined; limit?: number } = {},
    ): Promise<ChatResult<MessagePage>> {
      const found = await access(byId(channelId));
      if (!found.ok) return found;
      const limit = Math.min(Math.max(1, page.limit ?? PAGE_SIZE), PAGE_SIZE);
      return ok(
        await source.messages(found.data.userId, channelId, { before: page.before, limit }),
      );
    },

    async listThread(
      messageId: string,
    ): Promise<ChatResult<{ parent: Message; replies: Message[] }>> {
      const found = await messageAccess(messageId);
      if (!found.ok) return found;
      const { message, userId } = found.data;
      if (message.parentId) return fail("not_found");
      return ok({ parent: message, replies: await source.thread(userId, messageId) });
    },

    async listMembers(channelId: string): Promise<ChatResult<MemberList>> {
      const found = await access(byId(channelId));
      if (!found.ok) return found;
      return ok(await source.members(found.data.userId, channelId));
    },

    async postMessage(
      channelId: string,
      input: {
        text: string;
        parentId?: string | null | undefined;
        attachmentIds?: string[] | undefined;
        clientId?: string | undefined;
      },
    ): Promise<ChatResult<{ message: Message; thread: ThreadSummary | null }>> {
      const found = await access(byId(channelId));
      if (!found.ok) return found;
      const { userId, channel } = found.data;
      const parentId = input.parentId ?? null;
      const attachmentIds = [...new Set(input.attachmentIds ?? [])];
      const text = input.text.trim();

      if (parentId ? !channel.permissions.canReply : !channel.permissions.canPost) {
        return fail("forbidden");
      }
      if (text.length > MAX_MESSAGE_LENGTH) return fail("invalid");
      if (!text && attachmentIds.length === 0) return fail("invalid");
      if (attachmentIds.length > 0 && !channel.permissions.canAttach) return fail("forbidden");
      if (attachmentIds.length > MAX_ATTACHMENTS_PER_MESSAGE) return fail("invalid");

      if (parentId) {
        const parent = await source.message(userId, parentId);
        // On répond à un message du même canal, qui n'est pas lui-même une réponse.
        if (!parent || parent.channelId !== channelId || parent.parentId) return fail("not_found");
      }
      for (const id of attachmentIds) {
        const stored = await source.attachment(id);
        // Fichier envoyé par l'apprenant, dans ce canal, et pas encore utilisé.
        if (
          !stored ||
          stored.ownerId !== userId ||
          stored.channelId !== channelId ||
          stored.messageId
        ) {
          return fail("forbidden");
        }
      }

      const message = await source.createMessage(userId, {
        channelId,
        parentId,
        text,
        attachmentIds,
        clientId: input.clientId,
      });
      const parent = parentId ? await source.message(userId, parentId) : null;
      return ok({ message, thread: parent?.thread ?? null });
    },

    async toggleReaction(messageId: string, emoji: string): Promise<ChatResult<Reaction[]>> {
      if (!(REACTIONS as readonly string[]).includes(emoji)) return fail("invalid");
      const found = await messageAccess(messageId);
      if (!found.ok) return found;
      const { channel, userId, message } = found.data;
      if (!channel.permissions.canReact || message.type === "system") return fail("forbidden");
      return ok(await source.toggleReaction(userId, messageId, emoji));
    },

    async markRead(
      channelId: string,
      messageId: string,
    ): Promise<ChatResult<{ unreadCount: number }>> {
      const found = await access(byId(channelId));
      if (!found.ok) return found;
      const { userId } = found.data;
      const message = await source.message(userId, messageId);
      if (!message || message.channelId !== channelId || message.parentId) return fail("not_found");
      return ok({ unreadCount: await source.markRead(userId, channelId, messageId) });
    },

    async uploadAttachment(
      channelSlug: string,
      file: UploadInput,
    ): Promise<ChatResult<Attachment>> {
      const found = await access(bySlug(channelSlug));
      if (!found.ok) return found;
      const { userId, channel } = found.data;
      if (!channel.permissions.canAttach) return fail("forbidden");
      if (file.size <= 0) return fail("invalid");
      if (file.size > MAX_ATTACHMENT_BYTES) return fail("too_large");
      if (!isAcceptedMime(file.type)) return fail("bad_type");
      const bytes = await file.bytes();
      if (bytes.byteLength > MAX_ATTACHMENT_BYTES) return fail("too_large");
      if (!isAcceptedFile(file.type, bytes)) return fail("bad_type");
      return ok(
        await source.saveAttachment(userId, channel.id, {
          name: cleanFileName(file.name),
          mimeType: file.type,
          bytes,
        }),
      );
    },

    async getAttachment(
      channelSlug: string,
      attachmentId: string,
    ): Promise<ChatResult<StoredAttachment>> {
      const found = await access(bySlug(channelSlug));
      if (!found.ok) return found;
      const { userId, channel } = found.data;
      const stored = await source.attachment(attachmentId);
      if (!stored || stored.channelId !== channel.id) return fail("not_found");
      // Pas encore envoyé avec un message : seul l'auteur du dépôt y accède.
      if (!stored.messageId && stored.ownerId !== userId) return fail("not_found");
      return ok(stored);
    },

    /** Flux temps réel de l'apprenant : uniquement les événements de ses canaux. */
    async events(signal: AbortSignal): Promise<ChatResult<AsyncIterable<ChatEvent>>> {
      const userId = await currentUser();
      if (!userId) return fail("unauthorized");
      const allowed = new Set((await channelsOf(userId)).map((c) => c.id));
      const stream = source.events(userId, signal);
      return ok(
        (async function* filtered() {
          for await (const event of stream) {
            if (allowed.has(event.channelId)) yield event;
          }
        })(),
      );
    },
  };
}

export type ChatService = ReturnType<typeof createChatService>;
