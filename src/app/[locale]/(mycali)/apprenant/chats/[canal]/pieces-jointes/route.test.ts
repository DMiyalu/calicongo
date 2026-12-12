// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const upload = vi.hoisted(() => vi.fn());
vi.mock("@/server/learner/chats", () => ({ uploadAttachment: upload }));

const { POST } = await import("./route");

const ctx = { params: Promise.resolve({ locale: "fr", canal: "classic-level-3-boston" }) };

function request(body: BodyInit | null, headers: Record<string, string> = {}) {
  return new Request("http://localhost/fr/apprenant/chats/classic-level-3-boston/pieces-jointes", {
    method: "POST",
    body,
    headers,
  });
}

function form(file?: File) {
  const data = new FormData();
  if (file) data.append("file", file);
  return data;
}

describe("POST pièces jointes", () => {
  beforeEach(() => upload.mockReset());

  it("refuse un corps annoncé trop gros sans le lire (413)", async () => {
    const res = await POST(request(null, { "content-length": String(20 * 1024 * 1024) }), ctx);
    expect(res.status).toBe(413);
    expect(upload).not.toHaveBeenCalled();
  });

  it("sans fichier : 400", async () => {
    expect((await POST(request(form()), ctx)).status).toBe(400);
  });

  it("traduit les refus du service en statuts HTTP", async () => {
    const file = new File(["%PDF-1.4"], "devoir.pdf", { type: "application/pdf" });
    for (const [error, status] of [
      ["unauthorized", 401],
      ["forbidden", 403],
      ["not_found", 404],
      ["too_large", 413],
      ["bad_type", 415],
    ] as const) {
      upload.mockResolvedValueOnce({ ok: false, error });
      const res = await POST(request(form(file)), ctx);
      expect(res.status).toBe(status);
      expect(res.headers.get("cache-control")).toBe("private, no-store");
    }
  });

  it("envoi accepté : 201 et la pièce jointe", async () => {
    const attachment = {
      id: "a-1",
      name: "devoir.pdf",
      mimeType: "application/pdf",
      size: 8,
      url: "/x",
    };
    upload.mockResolvedValueOnce({ ok: true, data: attachment });
    const file = new File(["%PDF-1.4"], "devoir.pdf", { type: "application/pdf" });
    const res = await POST(request(form(file)), ctx);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual(attachment);
    const [slug, input] = upload.mock.calls[0] as [
      string,
      { name: string; bytes: () => Promise<Uint8Array> },
    ];
    expect(slug).toBe("classic-level-3-boston");
    expect(input.name).toBe("devoir.pdf");
    expect(new TextDecoder().decode(await input.bytes())).toBe("%PDF-1.4");
  });
});
