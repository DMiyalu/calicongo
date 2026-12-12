// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { SESSION_COOKIE } from "@/lib/session";
import { GET } from "./route";

const call = (query: string) =>
  GET(new NextRequest(`http://localhost:3000/api/session/expired${query}`));

describe("GET /api/session/expired", () => {
  it("efface le cookie du site et renvoie à la connexion dans la langue demandée", () => {
    const res = call("?lang=en");
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/en/connexion");
    const cookie = res.headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE}=`));
    expect(cookie).toMatch(/Max-Age=0/);
  });

  it.each(["?lang=xx", "?lang=//evil.com", "?next=https://evil.com", ""])(
    "langue invalide ou URL de retour ignorée (%j) : connexion en français",
    (query) => {
      expect(call(query).headers.get("location")).toBe("http://localhost:3000/fr/connexion");
    },
  );
});
