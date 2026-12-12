import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-next";

describe("safeNextPath (anti redirection ouverte)", () => {
  it.each([
    ["/fr/apprenant", "/apprenant"],
    ["/fr/apprenant/cours", "/apprenant/cours"],
    ["/fr/apprenant?onglet=paiements", "/apprenant?onglet=paiements"],
  ])("garde %s dans l'espace du rôle", (next, expected) => {
    expect(safeNextPath(next, "fr", "apprenant")).toBe(expected);
  });

  it.each([
    "",
    "https://evil.example",
    "//evil.example",
    "/fr/apprenant//evil.example",
    "/fr/apprenant\\..\\formateur",
    "/fr/apprenant-x",
    "/fr/formateur",
    "/en/apprenant",
    // eslint-disable-next-line no-script-url -- charge malveillante testée volontairement
    "javascript:alert(1)",
  ])("refuse %j et renvoie l'accueil de l'espace", (next) => {
    expect(safeNextPath(next, "fr", "apprenant")).toBe("/apprenant");
  });
});
