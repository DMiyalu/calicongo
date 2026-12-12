import { describe, expect, it } from "vitest";
import { matchSpace, spaceRedirect } from "./space-guard";

describe("matchSpace", () => {
  it("reconnaît les 4 espaces, avec ou sans sous-page", () => {
    expect(matchSpace("/fr/apprenant")).toEqual({ lang: "fr", role: "apprenant" });
    expect(matchSpace("/en/formateur/profile")).toEqual({ lang: "en", role: "formateur" });
    expect(matchSpace("/fr/entreprise/")).toEqual({ lang: "fr", role: "entreprise" });
    expect(matchSpace("/fr/tuteur")).toEqual({ lang: "fr", role: "tuteur" });
  });

  it("ignore les autres pages et les locales inconnues", () => {
    expect(matchSpace("/fr/programmes")).toBeNull();
    expect(matchSpace("/fr/apprenants")).toBeNull();
    expect(matchSpace("/de/apprenant")).toBeNull();
    expect(matchSpace("/fr")).toBeNull();
  });
});

describe("spaceRedirect", () => {
  const learner = { role: "apprenant" } as const;

  it("laisse passer une page hors espace", () => {
    expect(spaceRedirect("/fr/programmes", null)).toBeNull();
  });

  it("sans session : connexion avec retour à la page demandée", () => {
    expect(spaceRedirect("/fr/apprenant/cours", null, "?x=1")).toBe(
      `/fr/connexion?next=${encodeURIComponent("/fr/apprenant/cours?x=1")}`,
    );
  });

  it("autre profil : retour à la base de son propre espace", () => {
    expect(spaceRedirect("/en/formateur", learner)).toBe("/en/apprenant");
    expect(spaceRedirect("/fr/apprenant", { role: "entreprise" })).toBe("/fr/entreprise");
  });

  it("rubriques de la configuration (et leurs sous-pages) permises", () => {
    expect(spaceRedirect("/fr/apprenant", learner)).toBeNull();
    expect(spaceRedirect("/fr/apprenant/", learner)).toBeNull();
    expect(spaceRedirect("/fr/apprenant/cours/123", learner)).toBeNull();
    expect(spaceRedirect("/fr/apprenant/profile", learner)).toBeNull();
  });

  it("pages hors menu déclarées par le profil (inscription) permises", () => {
    expect(spaceRedirect("/fr/apprenant/inscription", learner)).toBeNull();
    expect(spaceRedirect("/en/apprenant/inscription/", learner)).toBeNull();
    expect(spaceRedirect("/fr/formateur/inscription", { role: "formateur" })).toBe("/fr/formateur");
  });

  it("rubrique absente de la configuration du profil : base de son espace", () => {
    expect(spaceRedirect("/fr/apprenant/inconnu", learner)).toBe("/fr/apprenant");
    expect(spaceRedirect("/fr/formateur/cours", { role: "formateur" })).toBe("/fr/formateur");
    expect(spaceRedirect("/fr/apprenant/coursx", learner)).toBe("/fr/apprenant");
  });
});
