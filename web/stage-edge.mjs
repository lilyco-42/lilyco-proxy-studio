// Run after prepare-portal.mjs when matching a different Studio release.
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
const files = [
  "index.html",
  "apps/zh/index.html",
  "apps/en/index.html",
  "sitemap.xml",
  "llms.txt",
  "robots.txt",
  "assets/lilyco-icon.png",
];
for (const file of readdirSync("dist/assets")) {
  if (/^[\w-]+-[\w-]{8,}\.(js|css)$/.test(file)) files.push("assets/" + file);
}
// Marketplace HTML stays on its independent release cycle and retains the origin CSP.
for (const file of readdirSync("dist/market/assets")) {
  if (/^[\w-]+-[\w-]{8,}\.(js|css|png)$/.test(file)) files.push("market/assets/" + file);
}
rmSync("dist-edge", { recursive: true, force: true });
for (const dir of ["assets", "market/assets", "apps/en", "apps/zh"])
  mkdirSync("dist-edge/" + dir, { recursive: true });
for (const file of files) copyFileSync("dist/" + file, "dist-edge/" + file);
