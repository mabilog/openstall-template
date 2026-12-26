import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // Next.js supplies this guard while bundling; outside it, the package always throws.
      "server-only": fileURLToPath(new URL("./tests/empty.ts", import.meta.url)),
    },
  },
  // The release tests run many real Git commands.
  test: { testTimeout: 30_000, include: ["{app,blocks,builder,modules,scripts,tests}/**/*.test.{ts,tsx}"] },
});
