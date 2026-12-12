"use server";

import { z } from "zod";
import { MAX_ATTACHMENTS_PER_MESSAGE, MAX_MESSAGE_LENGTH } from "@/config/chat";
import type { ChatResult } from "@/server/learner/chat-types";
import {
  listMembers,
  listMessages,
  listThread,
  markRead,
  postMessage,
  toggleReaction,
} from "@/server/learner/chats";

/**
 * Actions serveur des Chats. Elles valident la FORME des données (zod) puis délèguent au
 * service, qui revérifie la session, l'appartenance au canal et les droits.
 */

const id = z.string().min(1).max(200);

const INVALID = { ok: false, error: "invalid" } as const satisfies ChatResult<never>;

const postSchema = z.object({
  channelId: id,
  text: z.string().max(MAX_MESSAGE_LENGTH + 200),
  parentId: id.nullable().optional(),
  attachmentIds: z.array(id).max(MAX_ATTACHMENTS_PER_MESSAGE).optional(),
  clientId: z.string().max(100).optional(),
});

export async function postMessageAction(input: z.input<typeof postSchema>) {
  const parsed = postSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const { channelId, ...rest } = parsed.data;
  return postMessage(channelId, rest);
}

export async function toggleReactionAction(messageId: string, emoji: string) {
  const parsed = z
    .object({ messageId: id, emoji: z.string().max(16) })
    .safeParse({ messageId, emoji });
  if (!parsed.success) return INVALID;
  return toggleReaction(parsed.data.messageId, parsed.data.emoji);
}

export async function markReadAction(channelId: string, messageId: string) {
  const parsed = z.object({ channelId: id, messageId: id }).safeParse({ channelId, messageId });
  if (!parsed.success) return INVALID;
  return markRead(parsed.data.channelId, parsed.data.messageId);
}

export async function loadOlderAction(channelId: string, before: string) {
  const parsed = z.object({ channelId: id, before: id }).safeParse({ channelId, before });
  if (!parsed.success) return INVALID;
  return listMessages(parsed.data.channelId, { before: parsed.data.before });
}

export async function loadThreadAction(messageId: string) {
  if (!id.safeParse(messageId).success) return INVALID;
  return listThread(messageId);
}

export async function listMembersAction(channelId: string) {
  if (!id.safeParse(channelId).success) return INVALID;
  return listMembers(channelId);
}
