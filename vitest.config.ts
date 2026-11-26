import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["app/**/*.test.tsx", "demo/**/*.test.ts"],
    setupFiles: ["./app/test-setup.ts"],
    clearMocks: true,
    testTimeout: 10000,
  },
});
