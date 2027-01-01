import { defineConfig } from "vitest/config";

// Config séparée de vite.config.js : les tests n'ont pas besoin de Cloudflare
export default defineConfig({
  test: { include: ["tests/**/*.test.js"], testTimeout: 30000, hookTimeout: 30000 },
});
