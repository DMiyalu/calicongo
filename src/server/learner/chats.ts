import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { readSession, SESSION_COOKIE } from "@/lib/session";
import { createChatService } from "./chat-service";
import type { ChatSource } from "./chat-types";
import { demoChatSource } from "./chats.mock";

/**
 * Service SERVEUR des Chats (docs/05-student-chats/PROMPT.md §6). Les droits sont dans
 * src/config/chat.ts, appliqués par ./chat-service.ts à CHAQUE appel ; les données
 * viennent d'un adaptateur `ChatSource`.
 *
 * L'API CALI n'expose pas encore les chats : on utilise l'adaptateur de démonstration.
 * Brancher le vrai backend = écrire un `chats.api.ts` qui implémente `ChatSource` (dont
 * `events`, relais du flux SSE du backend), et le renvoyer ici.
 */
function source(): ChatSource {
  return demoChatSource();
}

/** Apprenant de la requête (le proxy et le layout ont déjà vérifié la session). */
const learnerId = cache(async (): Promise<string | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // readSession lit l'heure (expiration) : à la requête.
  await io();
  const session = readSession(token);
  return session?.role === "apprenant" ? session.sub : null;
});

const service = createChatService(learnerId, source());

type Service = ReturnType<typeof createChatService>;

/** Canaux de l'apprenant. `cache` : partagé par la liste, la page et le badge de la coque. */
export const listChannels = cache(() => service.listChannels());
export const getChatIdentity = cache(() => service.me());
export const getChannel = cache((slug: string) => service.getChannel(slug));
export const listMessages: Service["listMessages"] = (...a) => service.listMessages(...a);
export const listThread: Service["listThread"] = (...a) => service.listThread(...a);
export const listMembers: Service["listMembers"] = (...a) => service.listMembers(...a);
export const postMessage: Service["postMessage"] = (...a) => service.postMessage(...a);
export const toggleReaction: Service["toggleReaction"] = (...a) => service.toggleReaction(...a);
export const markRead: Service["markRead"] = (...a) => service.markRead(...a);
export const uploadAttachment: Service["uploadAttachment"] = (...a) =>
  service.uploadAttachment(...a);
export const getAttachment: Service["getAttachment"] = (...a) => service.getAttachment(...a);
export const chatEvents: Service["events"] = (...a) => service.events(...a);

/**
 * Ajout d'un apprenant au canal de sa classe, appelé par l'affectation (module 06). Pas de
 * vérification de session : c'est l'Administration (ou la répartition) qui affecte.
 */
export const joinClassChannel: ChatSource["joinClassChannel"] = (userId, input) =>
  source().joinClassChannel(userId, input);
