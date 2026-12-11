import { readFileSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { parse } from "smol-toml";
import { defineConfig } from "vite";

const clientGuide = parse(readFileSync(new URL("./client-guide.toml", import.meta.url), "utf8"));

const resourceCatalog = parse(readFileSync(new URL("./resources.toml", import.meta.url), "utf8"));

export default defineConfig({
  base: "./",
  define: {
    __CLIENT_GUIDE__: JSON.stringify(clientGuide),
    __RESOURCE_CATALOG__: JSON.stringify(resourceCatalog),
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 2048,
  },
});
