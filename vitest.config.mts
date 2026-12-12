import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov"],
      include: ["src/lib/**/*.ts", "src/env.ts", "src/env.server.ts", "src/app/api/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/lib/mock-api.ts", "src/lib/actions/**"],
      // Seuils bloquants (pre-push + CI) : à relever au fil des lots.
      thresholds: { lines: 75, functions: 70, branches: 70, statements: 75 },
    },
  },
});
