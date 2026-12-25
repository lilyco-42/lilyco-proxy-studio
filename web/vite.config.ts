import { preloadRoutes } from "./preload";
import { dictionary } from "./locale-build";
import { readFileSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { parse } from "smol-toml";
import { defineConfig } from "vite";

const clientGuide = parse(readFileSync(new URL("./client-guide.toml", import.meta.url), "utf8"));

const resourceCatalog = parse(readFileSync(new URL("./resources.toml", import.meta.url), "utf8"));
const downloadsCatalog = JSON.parse(readFileSync(new URL("./downloads-catalog.json", import.meta.url), "utf8"));

const portal = dictionary(new URL("./portal.toml", import.meta.url));
const items = resourceCatalog.items;
if (!Array.isArray(items) || items.length !== 3 ||
    items.some(item => typeof item !== "object" || !item || !("href" in item)
      || typeof item.href !== "string" || !/^https:\/\/[a-z0-9-]+\.lilyco42\.top\/$/.test(item.href))) {
  throw Error("Review portal icons and translations for the changed resource catalog");
}

export default defineConfig({
  base: "./",
  define: {
    __PORTAL__: portal,
    __BOOT__: dictionary(new URL("./boot.toml", import.meta.url)),
    __TUTORIAL__: dictionary(new URL("./tutorial.toml", import.meta.url)),
    __DOWNLOADS__: dictionary(new URL("./downloads-center.toml", import.meta.url)),
    __DOWNLOADS_CATALOG__: JSON.stringify(downloadsCatalog),
    __CLIENT_GUIDE__: JSON.stringify(clientGuide),
    __RESOURCE_CATALOG__: JSON.stringify(resourceCatalog),
  },
  plugins: [react(), tailwindcss(), preloadRoutes()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 2048,
  },
});
