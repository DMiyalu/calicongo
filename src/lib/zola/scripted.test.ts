import { describe, expect, it } from "vitest";
import { createScriptedProvider } from "./providers";
import { detectIntent, scriptedReply } from "./scripted";
import type { ZolaReplies } from "./types";

const replies: ZolaReplies = {
  prog: "P",
  camp: "C",
  test: "T",
  human: "H",
  fallback: "F",
};

describe("detectIntent", () => {
  it.each([
    ["Je veux parler à un conseiller", "human"],
    ["Comment passer le test de niveau ?", "test"],
    ["Où se trouve le campus de Limete ?", "camp"],
    ["Quel est le prix du cours ?", "prog"],
  ] as const)("%s → %s", (message, intent) => {
    expect(detectIntent(message)).toBe(intent);
  });

  it("ne devine rien sur un message hors sujet", () => {
    expect(detectIntent("bonjour")).toBeUndefined();
  });
});

describe("scriptedReply", () => {
  it("priorise l'intention explicite", () => {
    expect(scriptedReply(replies, "prix", "human")).toEqual({ text: "H", action: "whatsapp" });
  });

  it("renvoie la réponse par défaut", () => {
    expect(scriptedReply(replies, "bonjour")).toEqual({ text: "F", action: "whatsapp" });
  });

  it("est exposé par le provider scripté", async () => {
    const provider = createScriptedProvider(replies);
    await expect(provider.reply({ locale: "fr", message: "campus", history: [] })).resolves.toEqual(
      { text: "C", action: "campuses" },
    );
  });
});
