import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: "demo",
  base: "/",
  plugins: [react()],
  resolve: {
    alias: [{ find: /^next\/link$/, replacement: fileURLToPath(new URL("./demo/link.tsx", import.meta.url)) }],
  },
  css: { postcss: fileURLToPath(new URL("./postcss.config.mjs", import.meta.url)) },
  build: { outDir: "../dist/public-demo", emptyOutDir: true },
});
