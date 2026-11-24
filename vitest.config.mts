import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
    exclude: ["node_modules", ".next", "tests/e2e"],
    css: false,
    // Les rendus de pages complètes passent seuls en 1 à 3 s, mais dépassent les 5 s par défaut
    // quand toute la suite tourne en parallèle sur un poste chargé (relevé le 24/11/2026 : une
    // quinzaine d'échecs « timed out », aucun défaut). 20 s laisse la marge sans masquer un blocage.
    testTimeout: 20_000,
  },
});
