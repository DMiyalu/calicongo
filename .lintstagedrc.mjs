/** Contrôles du pre-commit, limités aux fichiers indexés. */
const config = {
  "*.{ts,tsx,mts,cts,js,mjs,cjs}": ["eslint --fix --max-warnings=0", "prettier --write"],
  "*.{json,md,css,yml,yaml}": "prettier --write",
};

export default config;
