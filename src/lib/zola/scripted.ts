import type { ZolaActionId, ZolaIntent, ZolaReplies, ZolaReply } from "./types";

const keywords: Record<ZolaIntent, RegExp> = {
  human: /conseill|humain|whats ?app|appeler|parler à|advisor|human|call|someone/i,
  test: /test|niveau|level|évaluation|placement/i,
  camp: /campus|gombe|limete|binza|pigeon|kinkole|lubumbashi|adresse|address|où|where|near|proche/i,
  prog: /programme|program|cours|course|classic|power|toefl|gre|online|prix|price|tarif|cost|anglais|english/i,
};

const actions: Record<ZolaIntent, ZolaActionId> = {
  prog: "programs",
  camp: "campuses",
  test: "register",
  human: "whatsapp",
};

/** Devine l'intention d'un message libre (réponses scriptées provisoires). */
export function detectIntent(message: string): ZolaIntent | undefined {
  return (Object.keys(keywords) as ZolaIntent[]).find((intent) => keywords[intent].test(message));
}

export function scriptedReply(
  replies: ZolaReplies,
  message: string,
  intent?: ZolaIntent,
): ZolaReply {
  const resolved = intent ?? detectIntent(message);
  if (!resolved) return { text: replies.fallback, action: "whatsapp" };
  return { text: replies[resolved], action: actions[resolved] };
}
