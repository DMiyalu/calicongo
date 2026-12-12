// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiSessionFrom,
  httpAuthApi,
  mockAuthApi,
  secondsUntil,
  siteRoleFrom,
  type Me,
} from "./auth-api";

/** Vérifie que le client appelle exactement le contrat de docs/api/auth.md. */
function stub(status: number, body?: unknown, headers: Record<string, string>[] = []) {
  const fetcher = vi.fn<typeof fetch>(() => {
    const h = new Headers(body === undefined ? {} : { "Content-Type": "application/json" });
    for (const header of headers) for (const [k, v] of Object.entries(header)) h.append(k, v);
    return Promise.resolve(
      new Response(body === undefined ? null : JSON.stringify(body), { status, headers: h }),
    );
  });
  return { fetcher, api: httpAuthApi("http://localhost:4000/api/v1/", fetcher) };
}

function sent(fetcher: ReturnType<typeof stub>["fetcher"]) {
  const [url, init] = fetcher.mock.calls[0] ?? [];
  return {
    url,
    method: init?.method,
    headers: new Headers(init?.headers),
    body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : null,
  };
}

const setCookie = {
  "Set-Cookie": "cali_session=tok_abc; Path=/; Expires=Wed, 01 Jan 2031 00:00:00 GMT; HttpOnly",
};
const opened = { identifier: "CE27-00042", expiresAt: "2031-01-01T00:00:00.000Z" };

describe("création de compte", () => {
  it("POST /auth/signup/code avec le seul contact", async () => {
    const { fetcher, api } = stub(204);
    await api.signupCode({ phone: "+243812345678" });
    const req = sent(fetcher);
    expect(req.url).toBe("http://localhost:4000/api/v1/auth/signup/code");
    expect(req.method).toBe("POST");
    expect(req.body).toEqual({ phone: "+243812345678" });
    expect(req.headers.get("authorization")).toBeNull();
    expect(req.headers.get("accept-language")).toBeNull();
  });

  it("POST /auth/signup/verify : contact + code, réponse verified ou existing", async () => {
    const { fetcher, api } = stub(200, { status: "existing", identifier: "CE27-00042" });
    expect(await api.signupVerify({ email: "jean@cali.cd" }, "012345")).toEqual({
      status: "existing",
      identifier: "CE27-00042",
    });
    expect(sent(fetcher).body).toEqual({ email: "jean@cali.cd", code: "012345" });
  });

  it("POST /auth/signup/complete : prénom et nom seulement, session du Set-Cookie", async () => {
    const { fetcher, api } = stub(201, opened, [setCookie]);
    const res = await api.signupComplete({ signupToken: "sgn", firstName: "Grâce", lastName: "M" });
    expect(res).toEqual({ ...opened, session: "cali_session=tok_abc" });
    expect(sent(fetcher).body).toEqual({ signupToken: "sgn", firstName: "Grâce", lastName: "M" });
  });

  it("une réponse de connexion sans Set-Cookie est une panne", async () => {
    const { api } = stub(201, opened);
    await expect(
      api.signupComplete({ signupToken: "s", firstName: "a", lastName: "b" }),
    ).rejects.toMatchObject({ code: "unavailable" });
  });
});

describe("connexion et compte", () => {
  it("POST /auth/login/code puis /auth/login/code/verify", async () => {
    const send = stub(204);
    await send.api.loginCode("CE27-00042");
    expect(sent(send.fetcher).body).toEqual({ identifier: "CE27-00042" });

    const verify = stub(200, opened, [setCookie]);
    const res = await verify.api.loginVerify("CE27-00042", "000123");
    expect(sent(verify.fetcher).url).toBe("http://localhost:4000/api/v1/auth/login/code/verify");
    expect(res.session).toBe("cali_session=tok_abc");
  });

  it("GET /me et POST /auth/logout renvoient la session dans l'en-tête Cookie", async () => {
    const me = stub(200, { id: "usr_1" });
    await me.api.me("cali_session=tok_abc");
    const req = sent(me.fetcher);
    expect(req.method).toBe("GET");
    expect(req.url).toBe("http://localhost:4000/api/v1/me");
    expect(req.headers.get("cookie")).toBe("cali_session=tok_abc");
    expect(req.body).toBeNull();

    const out = stub(204);
    await out.api.logout("cali_session=tok_abc");
    expect(sent(out.fetcher).headers.get("cookie")).toBe("cali_session=tok_abc");
    expect(sent(out.fetcher).body).toBeNull();
  });

  it("PATCH /me/students/{id} avec les seuls champs donnés", async () => {
    const { fetcher, api } = stub(200, { id: "stu_1" });
    await api.updateStudent("cali_session=t", "stu_1", { birthDate: "2001-05-14" });
    const req = sent(fetcher);
    expect(req.method).toBe("PATCH");
    expect(req.url).toBe("http://localhost:4000/api/v1/me/students/stu_1");
    expect(req.body).toEqual({ birthDate: "2001-05-14" });
  });

  it("identifiant oublié et confirmation d'e-mail", async () => {
    const recover = stub(204);
    await recover.api.recoverIdentifier({ email: "jean@cali.cd" });
    expect(sent(recover.fetcher).url).toMatch(/\/auth\/identifier\/recover$/);
    const email = stub(204);
    await email.api.verifyEmail("tok");
    expect(sent(email.fetcher).body).toEqual({ token: "tok" });
  });
});

describe("erreurs (RFC 9457)", () => {
  it("lit le champ code, jamais le texte", async () => {
    const { api } = stub(401, { code: "OTP_INVALID", detail: "Code faux" });
    await expect(api.loginVerify("CE27-00042", "111111")).rejects.toMatchObject({
      code: "OTP_INVALID",
      status: 401,
    });
  });

  it("RATE_LIMITED porte le délai retryAfter", async () => {
    const { api } = stub(429, { code: "RATE_LIMITED", retryAfter: 42 });
    const error = (await api.loginCode("CE27-00042").catch((e: unknown) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "RATE_LIMITED", retryAfter: 42 });
  });

  it.each([
    [500, { code: "INTERNAL" }],
    [400, { code: "INCONNU" }],
    [401, { error: "invalid_code" }],
    [502, undefined],
  ])("%i %j → unavailable", async (status, body) => {
    const { api } = stub(status, body);
    await expect(api.loginCode("CE27-00042")).rejects.toMatchObject({ code: "unavailable" });
  });

  it("réseau coupé → unavailable", async () => {
    const api = httpAuthApi("http://x", () => Promise.reject(new TypeError("fetch failed")));
    await expect(api.loginCode("CE27-00042")).rejects.toMatchObject({ code: "unavailable" });
  });
});

describe("outils", () => {
  it("apiSessionFrom garde la paire nom=valeur, y compris avec __Host-", () => {
    const res = (value: string) => new Response(null, { headers: [["Set-Cookie", value]] });
    expect(apiSessionFrom(res("__Host-cali_session=abc; Path=/; Secure"))).toBe(
      "__Host-cali_session=abc",
    );
    expect(apiSessionFrom(res("autre=1; Path=/"))).toBeNull();
    expect(apiSessionFrom(res("cali_session=; Path=/"))).toBeNull();
  });

  it("secondsUntil", () => {
    expect(secondsUntil("2030-01-01T00:01:00Z", Date.parse("2030-01-01T00:00:00Z"))).toBe(60);
    expect(secondsUntil("invalide")).toBe(1);
  });

  it("siteRoleFrom : apprenant, formateur, entreprise ; ni parent ni personnel", () => {
    const me = (roles: Me["roles"][number]["role"][], student: Me["student"]) =>
      ({ roles: roles.map((role) => ({ role, campusId: null })), student }) as Me;
    const student = { id: "s" } as NonNullable<Me["student"]>;
    expect(siteRoleFrom(me(["STUDENT"], student))).toBe("apprenant");
    expect(siteRoleFrom(me(["STUDENT"], null))).toBeNull();
    expect(siteRoleFrom(me(["TEACHER"], null))).toBe("formateur");
    expect(siteRoleFrom(me(["COMPANY"], null))).toBe("entreprise");
    expect(siteRoleFrom(me(["ADMIN"], null))).toBeNull();
  });
});

describe("maquette", () => {
  it("inscription : verified, compte créé, puis existing pour le même contact", async () => {
    const contact = { email: "maquette-1@cali.test" };
    const first = await mockAuthApi.signupVerify(contact, "123456");
    if (first.status !== "verified") throw new Error("attendu : verified");
    const opened = await mockAuthApi.signupComplete({
      signupToken: first.signupToken,
      firstName: "Grâce",
      lastName: "Mbuyi",
    });
    expect(opened.identifier).toMatch(/^CE\d{2}-\d{5}$/);
    const me = await mockAuthApi.me(opened.session);
    expect(me).toMatchObject({ identifier: opened.identifier, email: contact.email });
    expect(await mockAuthApi.signupVerify(contact, "123456")).toEqual({
      status: "existing",
      identifier: opened.identifier,
    });
  });

  it("session inconnue → UNAUTHENTICATED", async () => {
    await expect(mockAuthApi.me("cali_session=mock.xyz")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
  });
});
