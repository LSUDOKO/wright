import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["src/**/*.test.ts", "factory/**/*.test.ts", "fixtures/**/*.test.ts"],
    environment: "node",
    testTimeout: 30_000,
    coverage: { provider: "v8", include: ["src/money/**", "src/tax/**", "src/ubl/**", "src/validate/**"] },
  },
});
