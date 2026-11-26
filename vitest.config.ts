import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["app/**/*.test.tsx"],
    setupFiles: ["./app/test-setup.ts"],
    clearMocks: true,
    testTimeout: 10000,
  },
});
