import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Resolve "@/..." from tsconfig.json paths.
    tsconfigPaths: true,
    alias: {
      // "server-only" throws outside a React Server environment; tests import pure modules only.
      "server-only": new URL("./src/test/server-only-stub.ts", import.meta.url).pathname,
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
