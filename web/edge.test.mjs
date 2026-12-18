import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import worker from "./edge.mjs";

const origin = "https://lilyco42.top";
const read = (name) =>
  readFileSync(new URL("./dist-edge/" + name, import.meta.url), "utf8");

test("only public routes are advertised, with reciprocal localized catalogs", () => {
  const sitemap = read("sitemap.xml");
  const links = Array.from(
    sitemap.matchAll(/<loc>(.*?)<\/loc>/g),
    (match) => match[1],
  );
  assert.deepEqual(links, [
    origin + "/",
    origin + "/apps/zh/",
    origin + "/apps/en/",
  ]);
  for (const lang of ["zh", "en"]) {
    const page = read("apps/" + lang + "/index.html");
    for (const url of links.slice(1))
      assert.ok(page.includes('rel="alternate"') && page.includes(url));
    const data = JSON.parse(
      page.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1],
    );
    assert.equal(data.url, origin + "/apps/" + lang + "/");
    assert.equal(data.mainEntity.itemListElement.length, 3);
    for (const item of data.mainEntity.itemListElement) {
      assert.ok(read("llms.txt").includes(item.url));
      assert.match(item.url, /^https:\/\/[a-z0-9-]+\.lilyco42\.top\/$/);
    }
  }
  assert.ok(read("robots.txt").includes("Sitemap: " + origin + "/sitemap.xml"));
  assert.doesNotMatch(read("llms.txt"), /wallet|account\/|\/sub\/|\/api\//);
  assert.deepEqual(
    readdirSync(new URL("./dist-edge/", import.meta.url)).sort(),
    ["apps", "assets", "index.html", "llms.txt", "market", "robots.txt", "sitemap.xml"],
  );
});

test("only public GET/HEAD use assets and only fingerprinted chunks are immutable", async (t) => {
  const back = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("origin"),
  );
  const env = {
    ASSETS: {
      fetch: async (req) =>
        new Response("static", {
          status: req.url.endsWith("old-12345678.js") ? 404 : 200,
        }),
    },
  };
  for (const path of [
    "/api/v1/me",
    "/account/",
    "/sub/example",
    "/wallet-api/status",
    "/?setup=verge",
    "/assets/old-12345678.js",
    "/assets/a.js",
    "/market/",
    "/market/api/orders",
    "/market/assets/old-12345678.js",
    "/campus/account.html",
    "/campus/api/login",
  ]) {
    const request = new Request(origin + path);
    assert.equal(await (await worker.fetch(request, env)).text(), "origin");
    assert.equal(back.mock.calls.at(-1).arguments[0], request);
  }
  assert.equal(
    await (
      await worker.fetch(new Request(origin, { method: "POST" }), env)
    ).text(),
    "origin",
  );
  for (const path of [
    "/",
    "/robots.txt",
    "/sitemap.xml",
    "/llms.txt",
    "/apps/en/",
    "/apps/zh/",
    "/assets/new-12345678.css",
    "/market/assets/hero-B0Hi-AGL.png",
    "/market/assets/index-12345678.js",
  ]) {
    const res = await worker.fetch(new Request(origin + path), env);
    assert.equal(await res.text(), "static");
    assert.equal(
      res.headers.get("Cache-Control").includes("immutable"),
      path.startsWith("/assets/") || path.startsWith("/market/assets/"),
    );
    assert.equal(res.headers.get("Referrer-Policy"), "no-referrer");
  }
});
