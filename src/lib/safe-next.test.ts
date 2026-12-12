import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext (anti redirection ouverte)", () => {
  it.each([
    ["/fr/apprenant", "/apprenant"],
    ["/fr/apprenant/cours", "/apprenant/cours"],
    ["/fr/apprenant?onglet=paiements", "/apprenant?onglet=paiements"],
    ["/fr/inscription/cours", "/inscription/cours"],
    ["/fr/inscription/cours?programme=classic", "/inscription/cours?programme=classic"],
  ])("accepte %s", (next, expected) => {
    expect(safeNext("fr", "apprenant", next)).toBe(expected);
  });

  it.each([
    undefined,
    42,
    "",
    "https://evil.example",
    "//evil.example",
    "/fr//evil.example",
    "/fr/apprenant//evil.example",
    "/fr/apprenant\\..\\formateur",
    "/fr/apprenant-x",
    "/fr/formateur",
    "/fr/inscription",
    "/en/apprenant",
    `/fr/apprenant/${"x".repeat(600)}`,
    // eslint-disable-next-line no-script-url -- charge malveillante testée volontairement
    "javascript:alert(1)",
  ])("refuse %j et renvoie l'accueil de l'espace", (next) => {
    expect(safeNext("fr", "apprenant", next)).toBe("/apprenant");
  });
});
