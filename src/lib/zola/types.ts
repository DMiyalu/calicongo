/**
 * Contrat de Mister Zola. Pour brancher un vrai modèle d'IA, implémentez
 * `ZolaProvider` côté serveur (src/app/api/zola/route.ts) : la clé d'API reste
 * dans une variable d'environnement serveur, jamais dans le navigateur.
 */
export const zolaIntents = ["prog", "camp", "test", "human"] as const;
export type ZolaIntent = (typeof zolaIntents)[number];

export type ZolaActionId = "whatsapp" | "register" | "campuses" | "programs";

export interface ZolaMessage {
  id: string;
  from: "bot" | "me";
  text: string;
  action?: ZolaActionId;
}

export interface ZolaRequest {
  locale: string;
  message: string;
  /** Renseigné quand l'utilisateur clique une réponse rapide. */
  intent?: ZolaIntent | undefined;
  history: Pick<ZolaMessage, "from" | "text">[];
}

export interface ZolaReply {
  text: string;
  action?: ZolaActionId;
}

export interface ZolaProvider {
  reply(request: ZolaRequest): Promise<ZolaReply>;
}

export type ZolaReplies = Record<ZolaIntent | "fallback", string>;
