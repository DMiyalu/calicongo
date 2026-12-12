// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import fr from "../../../messages/fr.json";

/** L'application ne s'appelle plus « myCALI » : aucune trace dans le module de connexion. */
const root = join(__dirname, "../../..");
const moduleFiles = [
  ...readdirSync(join(root, "src/components/auth")).map((f) => `src/components/auth/${f}`),
  "src/app/[locale]/(auth)/layout.tsx",
  "src/app/[locale]/(auth)/connexion/page.tsx",
  "src/app/[locale]/(auth)/creer-un-compte/page.tsx",
  "src/lib/actions/auth.ts",
  "src/lib/session.ts",
].filter((f) => !f.endsWith("no-mycali.test.ts"));

describe("aucune occurrence de « myCALI »", () => {
  it.each(moduleFiles)("%s", (file) => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- liste fixe du dépôt
    expect(readFileSync(join(root, file), "utf8")).not.toMatch(/mycali/i);
  });

  it.each([
    ["fr", fr],
    ["en", en],
  ])("messages %s (authFlow et métadonnées de connexion)", (_, messages) => {
    const { loginTitle, loginDescription, registrationTitle, registrationDescription } =
      messages.meta;
    const text = JSON.stringify([
      messages.authFlow,
      loginTitle,
      loginDescription,
      registrationTitle,
      registrationDescription,
    ]);
    expect(text).not.toMatch(/mycali/i);
  });
});
