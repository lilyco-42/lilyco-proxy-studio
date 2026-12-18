// Run after prepare-portal.mjs when matching a different Studio release.
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
const files = [
  "index.html",
  "apps/zh/index.html",
  "apps/en/index.html",
  "sitemap.xml",
  "llms.txt",
  "robots.txt",
];
for (const file of readdirSync("dist/assets")) {
  if (/^[\w-]+-[\w-]{8,}\.(js|css)$/.test(file)) files.push("assets/" + file);
}
rmSync("dist-edge", { recursive: true, force: true });
for (const dir of ["assets", "apps/en", "apps/zh"])
  mkdirSync("dist-edge/" + dir, { recursive: true });
for (const file of files) copyFileSync("dist/" + file, "dist-edge/" + file);
