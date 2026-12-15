import { describe, expect, it } from "vitest";
import { activeItem, extraRoute, highlightedItem, itemPath, NAVIGATION } from "./navigation";

describe("NAVIGATION", () => {
  it("apprenant : 6 rubriques en 2 groupes + Profile, 5 onglets mobiles", () => {
    const { items } = NAVIGATION.apprenant;
    expect(items.filter((i) => i.group === "main").map((i) => i.key)).toEqual([
      "home",
      "courses",
      "chats",
    ]);
    expect(items.filter((i) => i.group === "record").map((i) => i.key)).toEqual([
      "payments",
      "certificates",
      "onboarding",
    ]);
    expect(items.filter((i) => i.mobile === "tab")).toHaveLength(5);
  });

  it("les autres profils n'ont qu'Accueil et Profile", () => {
    for (const role of ["formateur", "entreprise", "tuteur"] as const) {
      expect(NAVIGATION[role].items.map((i) => i.key)).toEqual(["home", "profile"]);
      expect(NAVIGATION[role].base).toBe(`/${role}`);
    }
  });
});

describe("activeItem", () => {
  const nav = NAVIGATION.apprenant;

  it("déduit la rubrique de l'URL, sous-pages comprises", () => {
    expect(activeItem(nav, "/apprenant")?.key).toBe("home");
    expect(activeItem(nav, "/apprenant/")?.key).toBe("home");
    expect(activeItem(nav, "/apprenant/cours")?.key).toBe("courses");
    expect(activeItem(nav, "/apprenant/cours/123")?.key).toBe("courses");
    expect(activeItem(nav, "/apprenant/profile")?.key).toBe("profile");
    expect(activeItem(nav, "/apprenant/onboarding")?.key).toBe("onboarding");
  });

  it("aucune rubrique hors de l'espace ou sur un préfixe partiel", () => {
    expect(activeItem(nav, "/formateur")).toBeUndefined();
    expect(activeItem(nav, "/apprenant/coursx")).toBeUndefined();
  });

  it("itemPath joint la base et la rubrique", () => {
    const chats = nav.items.find((i) => i.key === "chats");
    expect(chats && itemPath(nav, chats)).toBe("/apprenant/chats");
  });
});

describe("pages hors menu", () => {
  const nav = NAVIGATION.apprenant;

  it("l'inscription garde « Accueil » en évidence, sans titre de rubrique", () => {
    expect(activeItem(nav, "/apprenant/inscription")).toBeUndefined();
    expect(highlightedItem(nav, "/apprenant/inscription")?.key).toBe("home");
    expect(highlightedItem(nav, "/apprenant/inscription/paiement/p1")?.key).toBe("home");
    expect(highlightedItem(nav, "/apprenant/cours/1")?.key).toBe("courses");
  });

  it("l'inscription est un parcours plein écran sur mobile", () => {
    expect(extraRoute(nav, "/apprenant/inscription/confirmation/1")?.flow).toBe(true);
    expect(extraRoute(nav, "/apprenant/test-de-niveau")?.flow).toBeUndefined();
    expect(extraRoute(nav, "/apprenant/inscriptionx")).toBeUndefined();
  });
});
