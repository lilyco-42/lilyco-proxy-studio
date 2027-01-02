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
  "hub/index.html",
  "ai/index.html",
  "tools/index.html",
  "games/index.html",
  "llm/index.html",
  "apps/zh/index.html",
  "apps/en/index.html",
  "guides/index.html",
  "guides/ai-proxy/index.html",
  "guides/ai-steam-pricing/index.html",
  "guides/chatgpt-claude-fix/index.html",
  "guides/clash-ai-routing/index.html",
  "guides/moji-manga/index.html",
  "guides/lyco-music/index.html",
  "guides/lilyco-app/index.html",
  "guides/ai-studio/index.html",
  "guides/topup-membership/index.html",
  "guides/market-campus/index.html",
  "guides/developer-api/index.html",
  "sitemap.xml",
  "llms.txt",
  "robots.txt",
  "assets/lilyco-icon.png",
  "market/index.html",
  "campus/account.js",
  "campus/account.css",
  "campus/routes.css",
];
for (const file of readdirSync("dist/assets")) {
  if (/^[\w-]+-[\w-]{8,}\.(js|css)$/.test(file)) files.push("assets/" + file);
}
// The Worker preserves the marketplace CSP on its document and assets.
for (const file of readdirSync("dist/market/assets")) {
  if (/^[\w-]+-[\w-]{8,}\.(js|css|png)$/.test(file))
    files.push("market/assets/" + file);
}
// Commercial-safe original AI cursor theme sprites (96x96 transparent PNGs) & official game operator catalogs.
for (const file of readdirSync("public/cursors")) {
  if (/^[a-z0-9_-]+\.(png|json)$/.test(file)) files.push("cursors/" + file);
}
rmSync("dist-edge", { recursive: true, force: true });
for (const dir of [
  "hub",
  "ai",
  "tools",
  "games",
  "llm",
  "assets",
  "cursors",
  "market/assets",
  "campus",
  "apps/en",
  "apps/zh",
  "guides",
  "guides/ai-proxy",
  "guides/ai-steam-pricing",
  "guides/chatgpt-claude-fix",
  "guides/clash-ai-routing",
  "guides/moji-manga",
  "guides/lyco-music",
  "guides/lilyco-app",
  "guides/ai-studio",
  "guides/topup-membership",
  "guides/market-campus",
  "guides/developer-api",
])
  mkdirSync("dist-edge/" + dir, { recursive: true });
for (const file of files) copyFileSync("dist/" + file, "dist-edge/" + file);

// The main site mirrors its versioned APK in R2. Keep the original same-site
// link even when a local desktop build uses the GitHub fallback.
copyFileSync("public/campus/index.html", "dist-edge/campus/index.html");
for (const page of ["account", "referral", "routes"]) {
  mkdirSync("dist-edge/campus/" + page);
  copyFileSync(
    "dist/campus/" + page + ".html",
    "dist-edge/campus/" + page + "/index.html",
  );
}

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
