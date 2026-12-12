// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { ApiError, httpAuthApi } from "./auth-api";

/** Vérifie que le client appelle exactement le contrat de docs/api/auth.md. */
function stub(status: number, body?: unknown) {
  const fetcher = vi.fn<typeof fetch>(() =>
    Promise.resolve(
      body === undefined
        ? new Response(null, { status })
        : new Response(JSON.stringify(body), {
            status,
            headers: { "Content-Type": "application/json" },
          }),
    ),
  );
  return { fetcher, api: httpAuthApi("https://api.test/v1/", fetcher) };
}

function sent(fetcher: ReturnType<typeof stub>["fetcher"]) {
  const [url, init] = fetcher.mock.calls[0] ?? [];
  const headers = new Headers(init?.headers);
  return {
    url,
    method: init?.method,
    headers,
    body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : null,
  };
}

const user = { id: "usr_1", role: "apprenant", status: "actif" };

describe("POST /auth/otp/send", () => {
  it("envoie la demande et la langue", async () => {
    const { fetcher, api } = stub(200, { requestId: "req_1", expiresIn: 600, resendIn: 45 });
    const res = await api.sendCode(
      { purpose: "signup", channel: "sms", destination: "+243812345678", role: "formateur" },
      "fr",
    );
    expect(res).toEqual({ requestId: "req_1", expiresIn: 600, resendIn: 45 });
    const req = sent(fetcher);
    expect(req.url).toBe("https://api.test/v1/auth/otp/send");
    expect(req.method).toBe("POST");
    expect(req.headers.get("content-type")).toBe("application/json");
    expect(req.headers.get("accept-language")).toBe("fr");
    expect(req.body).toEqual({
      purpose: "signup",
      channel: "sms",
      destination: "+243812345678",
      role: "formateur",
    });
  });

  it("traduit account_not_found (404)", async () => {
    const { api } = stub(404, { error: "account_not_found", message: "…" });
    await expect(
      api.sendCode({ purpose: "login", channel: "sms", destination: "+243812345678" }, "fr"),
    ).rejects.toMatchObject({ code: "account_not_found", status: 404 });
  });
});

describe("POST /auth/otp/verify", () => {
  it("envoie requestId, code et remember", async () => {
    const body = { status: "authenticated", accessToken: "jwt", expiresIn: 3600, user };
    const { fetcher, api } = stub(200, body);
    expect(await api.verifyCode("req_1", "123456", true)).toEqual(body);
    const req = sent(fetcher);
    expect(req.url).toBe("https://api.test/v1/auth/otp/verify");
    expect(req.body).toEqual({ requestId: "req_1", code: "123456", remember: true });
  });

  it("traduit invalid_code et code_expired", async () => {
    await expect(
      stub(400, { error: "invalid_code" }).api.verifyCode("r", "1", false),
    ).rejects.toMatchObject({ code: "invalid_code" });
    await expect(
      stub(410, { error: "code_expired" }).api.verifyCode("r", "1", false),
    ).rejects.toMatchObject({ code: "code_expired" });
  });
});

describe("POST /auth/register", () => {
  it("envoie le jeton d'inscription en Bearer et le profil", async () => {
    const body = { status: "authenticated", accessToken: "jwt", expiresIn: 3600, user };
    const { fetcher, api } = stub(201, body);
    const profile = {
      firstName: "Grâce",
      lastName: "Mbuyi",
      postName: null,
      birthDate: "2001-05-14",
      commune: "Gombe",
    };
    expect(await api.register("sgn_1", profile)).toEqual(body);
    const req = sent(fetcher);
    expect(req.url).toBe("https://api.test/v1/auth/register");
    expect(req.headers.get("authorization")).toBe("Bearer sgn_1");
    expect(req.body).toEqual(profile);
  });
});

describe("POST /auth/logout", () => {
  it("envoie le jeton d'accès, sans corps, et accepte 204", async () => {
    const { fetcher, api } = stub(204);
    await expect(api.logout("jwt")).resolves.toBeUndefined();
    const req = sent(fetcher);
    expect(req.url).toBe("https://api.test/v1/auth/logout");
    expect(req.headers.get("authorization")).toBe("Bearer jwt");
    expect(req.body).toBeNull();
  });
});

describe("pannes", () => {
  it("5xx, code inconnu, réponse illisible ou réseau coupé → unavailable", async () => {
    const send = (api: ReturnType<typeof httpAuthApi>) => api.verifyCode("r", "123456", true);
    await expect(send(stub(500, { error: "invalid_code" }).api)).rejects.toMatchObject({
      code: "unavailable",
      status: 500,
    });
    await expect(send(stub(418, { error: "teapot" }).api)).rejects.toMatchObject({
      code: "unavailable",
    });
    await expect(send(stub(200).api)).rejects.toMatchObject({ code: "unavailable" });
    const down = httpAuthApi("https://api.test", () =>
      Promise.reject(new TypeError("fetch failed")),
    );
    await expect(send(down)).rejects.toBeInstanceOf(ApiError);
  });
});
