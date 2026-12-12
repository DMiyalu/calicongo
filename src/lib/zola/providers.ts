import { env } from "@/env";
import { scriptedReply } from "./scripted";
import type { ZolaProvider, ZolaReplies, ZolaReply } from "./types";

/** Réponses scriptées, calculées dans le navigateur (aucun appel réseau). */
export function createScriptedProvider(replies: ZolaReplies): ZolaProvider {
  return {
    reply({ message, intent }) {
      return Promise.resolve(scriptedReply(replies, message, intent));
    },
  };
}

/** Passe par la route serveur /api/zola (où brancher un vrai modèle d'IA). */
export const apiProvider: ZolaProvider = {
  async reply(request) {
    const res = await fetch("/api/zola", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!res.ok) throw new Error(`Zola ${res.status}`);
    return (await res.json()) as ZolaReply;
  },
};

/** `NEXT_PUBLIC_ZOLA_PROVIDER=api` pour utiliser la route serveur. */
export function getZolaProvider(replies: ZolaReplies): ZolaProvider {
  return env.NEXT_PUBLIC_ZOLA_PROVIDER === "api" ? apiProvider : createScriptedProvider(replies);
}
