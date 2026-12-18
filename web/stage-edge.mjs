// Run after prepare-portal.mjs when matching a different Studio release.
import { parse } from "smol-toml";
import {
  readFileSync,
  writeFileSync,
  copyFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from "node:fs";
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
  if (/^[\w-]+-[\w-]{8,}\.(js|css|png)$/.test(file))
    files.push("market/assets/" + file);
}
rmSync("dist-edge", { recursive: true, force: true });
for (const dir of ["assets", "market/assets", "apps/en", "apps/zh"])
  mkdirSync("dist-edge/" + dir, { recursive: true });
for (const file of files) copyFileSync("dist/" + file, "dist-edge/" + file);

// Match Rust's EcosystemSku serialization, including its default opt-out.
// Only the public contract is copied, never future internal TOML fields.
const { skus } = parse(readFileSync("../config/ecosystem-skus.toml", "utf8"));
const catalog = skus.map((sku) => {
  const record = { accepts_wallet: sku.accepts_wallet ?? false };
  if (typeof record.accepts_wallet !== "boolean")
    throw Error("Invalid wallet flag");
  for (const key of [
    "sku",
    "product",
    "tier",
    "name",
    "badge",
    "fulfill_url",
    "description",
  ]) {
    if (typeof sku[key] !== "string") throw Error("Invalid SKU " + key);
    record[key] = sku[key];
  }
  for (const key of ["points_cost", "duration_days"]) {
    if (!Number.isSafeInteger(sku[key]) || sku[key] < 1)
      throw Error("Invalid SKU " + key);
    record[key] = sku[key];
  }
  return record;
});
writeFileSync(
  "dist-edge/public-skus.json",
  JSON.stringify({ ok: true, points_per_cny: 10, skus: catalog }),
);
