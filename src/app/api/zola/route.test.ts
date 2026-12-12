import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));

const { POST } = await import("./route");

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/zola", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("POST /api/zola", () => {
  it("répond à une requête valide", async () => {
    const res = await post({ locale: "fr", message: "campus" });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ text: "replies.camp", action: "campuses" });
  });

  it.each([
    ["JSON invalide", "{"],
    ["locale inconnue", { locale: "de", message: "hi" }],
    ["message vide", { locale: "fr", message: "   " }],
    ["message trop long", { locale: "fr", message: "x".repeat(501) }],
    [
      "historique trop long",
      { locale: "fr", message: "hi", history: Array(31).fill({ from: "me", text: "x" }) },
    ],
  ])("rejette : %s (400)", async (_label, body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
  });
});
