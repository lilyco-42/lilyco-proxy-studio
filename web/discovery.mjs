import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parse } from "smol-toml";

const origin = "https://lilyco42.top";
const copy = parse(readFileSync("portal.toml", "utf8"));
const items = parse(readFileSync("resources.toml", "utf8")).items;
const locales = { zh: "zh-CN", en: "en" };
const keys = Object.keys(locales);
const url = (key) => origin + "/apps/" + key + "/";
const escape = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const write = (name, body) => writeFileSync("dist/" + name, body);
const links = keys
  .map(
    (k) =>
      `<a lang="${locales[k]}" href="/apps/${k}/">${escape(copy[k].directory)}</a>`,
  )
  .join(" · ");
const alternates = keys
  .map(
    (k) => `<link rel="alternate" hreflang="${locales[k]}" href="${url(k)}">`,
  )
  .join("\n");
const icon = origin + "/assets/lilyco-icon.png";
const branding = `<link rel="icon" type="image/png" sizes="512x512" href="${icon}">
<link rel="apple-touch-icon" href="${icon}">
<meta property="og:site_name" content="Lilyco">
<meta property="og:image" content="${icon}">
<meta property="og:image:alt" content="Lilyco">
<meta name="twitter:card" content="summary">`;
const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Lilyco",
  url: origin + "/",
  description: copy.zh.intro,
  image: icon,
  inLanguage: ["zh-CN", "en"],
};
const pages = [origin + "/"];
let summary = "# Lilyco\n";
for (const k of keys) {
  const t = copy[k];
  const lang = locales[k];
  const title = "Lilyco · " + t.directory;
  const apps = items.map(({ href }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    url: href,
    name: t.names[i],
    description: t.details[i],
  }));
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: url(k),
    name: title,
    inLanguage: lang,
    description: t.intro,
    mainEntity: { "@type": "ItemList", itemListElement: apps },
  };
  pages.push(url(k));
  summary +=
    `\n## [${title}](${url(k)})\n\n${t.intro}\n\n` +
    apps.map((a) => `- [${a.name}](${a.url}): ${a.description}\n`).join("");
  mkdirSync("dist/apps/" + k, { recursive: true });
  write(
    "apps/" + k + "/index.html",
    `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
${branding}
<meta name="description" content="${escape(t.intro)}">
<link rel="canonical" href="${url(k)}">
${alternates}
<meta property="og:title" content="${escape(title)}">
<meta property="og:url" content="${url(k)}">
<meta property="og:type" content="website">
<meta property="og:description" content="${escape(t.intro)}">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>
<style>
:root{color-scheme:light dark;background:light-dark(#fcfcfc,#191919);color:light-dark(#1c1b1b,#e5e2e1);font:106%/1.65 "Google Sans Flex","Inter","PingFang SC","Noto Sans SC",system-ui,sans-serif;font-optical-sizing:auto}
body{max-inline-size:48rem;margin-inline:auto;padding-block:clamp(1.25rem,5vw,3.5rem);padding-inline:clamp(1rem,4vw,2rem)}
nav{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding-block-end:1rem;border-block-end:1px solid light-dark(rgba(28,28,28,.08),rgba(255,255,255,.08))}
a{color:light-dark(#1157ce,#a1c9ff);text-underline-offset:.24em;padding-block:.35rem}
a:focus-visible{outline:2px solid light-dark(#1157ce,#a1c9ff);outline-offset:3px;border-radius:4px}
h1{font-size:clamp(1.6rem,4.5vw,2.4rem);line-height:1.2;letter-spacing:-.025em;margin-block:1.4em .4em}
article{padding:1.1rem 1.25rem;margin-block-start:1rem;border-radius:16px;background:light-dark(#f0f4f9,#1e1f20);border:1px solid light-dark(rgba(28,28,28,.08),rgba(255,255,255,.08))}
h2{font-size:1.15rem;margin:0 0 .35rem}article p{margin:0;color:light-dark(#45474a,#c6c6ca)}
@media(forced-colors:active){article{border:1px solid CanvasText}a:focus-visible{outline:2px solid Highlight}}
</style></head><body>
<nav><a href="/">Lilyco · ${escape(t.home)}</a><span>${links}</span></nav>
<main><h1>${escape(title)}</h1><p>${escape(t.intro)}</p>
${apps.map((a) => `<article><h2><a href="${a.url}">${escape(a.name)}</a></h2><p>${escape(a.description)}</p></article>`).join("\n")}
</main></body></html>\n`,
  );
}
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((page) => `  <url><loc>${page}</loc></url>`).join("\n")}
</urlset>\n`,
);
write(
  "robots.txt",
  "User-agent: *\n" +
    [
      "/api/",
      "/internal/",
      "/wallet-api/",
      "/sub/",
      "/account/",
      "/proxy-studio/",
      "/studio/",
      "/panel/",
      "/downloads/",
      "/lyco/",
      "/*?",
    ]
      .map((path) => "Disallow: " + path)
      .join("\n") +
    "\n\nSitemap: " +
    origin +
    "/sitemap.xml\n",
);
write("llms.txt", summary);
const index = readFileSync("dist/index.html", "utf8");
if (!index.includes('id="ly-retry"') || index.includes('rel="canonical"'))
  throw Error("Unexpected portal template");
write(
  "index.html",
  index
    .replace(
      "</head>",
      `<noscript><style>#ly-start [data-nosnippet]{display:none}</style></noscript>
${branding}
<script type="application/ld+json">${JSON.stringify(website).replaceAll("<", "\u003c")}</script>
<link rel="canonical" href="${origin}/">
<meta name="description" content="${escape(copy.zh.intro)}">
<meta property="og:title" content="${escape(copy.zh.title)}">
<meta property="og:description" content="${escape(copy.zh.intro)}">
<meta property="og:url" content="${origin}/">
<meta property="og:type" content="website">
</head>`,
    )
    .replace(
      "<strong>Lilyco</strong>",
      `<strong>Lilyco</strong>
      <p style="max-width:32em;padding:0 1.5em">${escape(copy.zh.intro)}</p>
      <noscript><nav>${links}</nav></noscript>`,
    ),
);
