// @ts-check
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import security from "eslint-plugin-security";
import tseslint from "typescript-eslint";

/**
 * Règles qualité / sécurité BLOQUANTES (lint lancé avec --max-warnings=0
 * au pre-commit et en CI). Toute exception doit être locale et justifiée :
 *   // eslint-disable-next-line <règle> -- <raison>
 */

// Les plugins react, jsx-a11y et @typescript-eslint sont déjà enregistrés par
// eslint-config-next : on n'en reprend que les règles (pas de double enregistrement).
const rulesOf = (/** @type {any[]} */ configs) =>
  Object.assign({}, ...configs.map((c) => c.rules ?? {}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  security.configs.recommended,

  {
    name: "cali/base",
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // `role` est aussi une prop métier de nos composants (ComingSoon…) : seul le DOM compte.
      "jsx-a11y/aria-role": ["error", { ignoreNonDOM: true }],
      eqeqeq: ["error", "always"],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-debugger": "error",
      "no-alert": "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
      "no-var": "error",
      "prefer-const": "error",
      "object-shorthand": "error",
      "react/no-danger": "error",
      "react/jsx-no-target-blank": ["error", { allowReferrer: false }],
      "react/jsx-no-script-url": "error",
      // Variables d'environnement : uniquement via src/env.ts (validées par Zod).
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "Lire les variables d'environnement via '@/env' (validées par Zod).",
        },
      ],
      // Trop de faux positifs sur l'indexation d'objets typés ; TypeScript couvre ce cas.
      "security/detect-object-injection": "off",
    },
  },

  {
    name: "cali/typescript-type-checked",
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      ...rulesOf(tseslint.configs.recommendedTypeCheckedOnly),
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description", "ts-ignore": true, "ts-nocheck": true },
      ],
    },
  },

  {
    name: "cali/config-files",
    files: ["*.config.{js,mjs,ts,mts}", "src/env.ts", "src/env.server.ts"],
    rules: { "no-restricted-properties": "off" },
  },

  {
    name: "cali/tests",
    files: ["**/*.test.{ts,tsx}", "test/**"],
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/unbound-method": "off",
    },
  },

  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts", "public/**"]),
]);

export default eslintConfig;
