import { describe, expect, it } from "vitest";
import { alternates, pageMetadata } from "./seo";

describe("seo", () => {
  it("génère canonique et hreflang", () => {
    expect(alternates("en", "/campus")).toEqual({
      canonical: "/en/campus",
      languages: { fr: "/fr/campus", en: "/en/campus", "x-default": "/fr/campus" },
    });
  });

  it("génère les métadonnées Open Graph", () => {
    const meta = pageMetadata({ locale: "fr", title: "Accueil" });
    expect(meta.openGraph).toMatchObject({ locale: "fr_CD", url: "/fr", title: "Accueil" });
  });
});
