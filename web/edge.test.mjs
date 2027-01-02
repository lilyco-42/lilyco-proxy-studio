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
    origin + "/hub/",
    origin + "/ai/",
    origin + "/tools/",
    origin + "/games/",
    origin + "/llm/",
    origin + "/guides/",
    origin + "/setup/",
    origin + "/downloads/",
    origin + "/docs",
    origin + "/guides/ai-proxy/",
    origin + "/guides/ai-steam-pricing/",
    origin + "/guides/moji-manga/",
    origin + "/guides/lyco-music/",
    origin + "/guides/lilyco-app/",
    origin + "/guides/ai-studio/",
    origin + "/guides/topup-membership/",
    origin + "/guides/market-campus/",
    origin + "/guides/developer-api/",
    origin + "/guides/chatgpt-claude-fix/",
    origin + "/guides/clash-ai-routing/",
    origin + "/apps/zh/",
    origin + "/apps/en/",
    origin + "/campus/",
  ]);
  for (const lang of ["zh", "en"]) {
    const page = read("apps/" + lang + "/index.html");
    for (const url of [origin + "/apps/zh/", origin + "/apps/en/"])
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
  assert.ok(!read("robots.txt").includes("Disallow: /downloads/\n"));
  assert.ok(read("ai/index.html").includes('rel="canonical" href="https://lilyco42.top/ai/"'));
  for (const sub of ["hub", "tools", "games", "llm"]) {
    const html = read(`${sub}/index.html`);
    assert.ok(html.includes(`rel="canonical" href="https://lilyco42.top/${sub}/"`));
    assert.doesNotMatch(html, /VPN|代理专线|梯子|节点/);
    for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => new Function(m[1]), `JS syntax error in ${sub}/index.html`);
    }
  }
  assert.ok(read("public-skus.json").includes('"ai_trial_7d"'));
  assert.ok(read("public-skus.json").includes('"ai_go_1m"'));
  assert.doesNotMatch(read("llms.txt"), /wallet|account\/|\/sub\/|\/api\//);
  assert.deepEqual(
    readdirSync(new URL("./dist-edge/", import.meta.url)).sort(),
    [
      "ai",
      "apps",
      "assets",
      "campus",
      "cursors",
      "games",
      "guides",
      "hub",
      "index.html",
      "llm",
      "llms.txt",
      "market",
      "public-skus.json",
      "robots.txt",
      "sitemap.xml",
      "tools",
    ],
  );
  const toolsHtml = read("tools/index.html");
  assert.ok(toolsHtml.includes("curDesktopGuide"));
  assert.ok(toolsHtml.includes("curAkPanel"));
  assert.ok(toolsHtml.includes('data-ugc-series="明日方舟"'));
  assert.ok(toolsHtml.includes("LilycoCursorStudio-0.4.3-windows-x86_64.msi"));
  assert.ok(toolsHtml.includes("LilycoCursorStudio-0.4.3-linux-x86_64.AppImage"));
  assert.ok(toolsHtml.includes("scripts/install.ps1"));
  assert.ok(toolsHtml.includes("scripts/install.sh"));
  assert.ok(toolsHtml.includes("/cursors/ragdoll_arrow_f0.png"));
  assert.ok(toolsHtml.includes("/cursors/corgi_arrow_f0.png"));
});

test("cursor AI sprite assets serve directly from Worker ASSETS with 24h cache", async () => {
  const sprite = readFileSync(new URL("./dist-edge/cursors/ragdoll_arrow_f0.png", import.meta.url));
  assert.equal(sprite.readUInt32BE(0), 0x89504e47); // PNG magic
  const res = await worker.fetch(new Request(origin + "/cursors/ragdoll_arrow_f0.png"), {
    ASSETS: { fetch: async () => new Response(sprite, { headers: { "Content-Type": "image/png" } }) },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Lilyco-Delivery"), "worker");
  assert.equal(res.headers.get("Cache-Control"), "public, max-age=86400");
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
    "/sub/example",
    "/wallet-api/status",
    "/assets/old-12345678.js",
    "/assets/a.js",
    "/market/api/orders",
    "/market/assets/old-12345678.js",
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
    "/account/",
    "/setup/",
    "/?setup=verge",
    "/downloads/",
    "/robots.txt",
    "/sitemap.xml",
    "/llms.txt",
    "/apps/en/",
    "/apps/zh/",
    "/hub/",
    "/tools/",
    "/tools/?tool=cover",
    "/tools/?tool=cursor",
    "/games/",
    "/llm/",
    "/guides/",
    "/guides/ai-proxy/",
    "/guides/ai-steam-pricing/",
    "/guides/moji-manga/",
    "/guides/lyco-music/",
    "/guides/lilyco-app/",
    "/guides/ai-studio/",
    "/guides/topup-membership/",
    "/guides/market-campus/",
    "/guides/developer-api/",
    "/assets/new-12345678.css",
    "/market/",
    "/campus/account.html",
    "/campus/",
    "/market/assets/hero-B0Hi-AGL.png",
    "/market/assets/index-12345678.js",
    "/campus/account.html?unknown",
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

test("homepage exposes readable copy, site identity and a cache-revalidated icon", async () => {
  const html = read("index.html");
  const schema = JSON.parse(
    html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1],
  );
  assert.equal(schema["@type"], "WebSite");
  assert.equal(schema.url, origin + "/");
  assert.ok(html.split("<body>")[1].includes(schema.description));
  assert.doesNotMatch(html, /正在载入|重新加载/);
  assert.match(
    html,
    /<div data-nosnippet[^>]*>[\s\S]*?id="ly-retry"[^>]*><\/a><\/div>/,
  );
  assert.equal(schema.image, origin + "/assets/lilyco-icon.png");
  for (const page of [
    html,
    read("apps/en/index.html"),
    read("apps/zh/index.html"),
  ]) {
    assert.ok(
      page.includes(
        'rel="icon" type="image/png" sizes="512x512" href="' +
          schema.image +
          '"',
      ),
    );
  }
  const icon = readFileSync(
    new URL("./dist-edge/assets/lilyco-icon.png", import.meta.url),
  );
  assert.equal(icon.readUInt32BE(16), 512);
  assert.equal(icon.readUInt32BE(20), 512);
  const response = await worker.fetch(new Request(schema.image), {
    ASSETS: { fetch: async () => new Response(icon) },
  });
  assert.equal(response.headers.get("Cache-Control"), "no-cache");
  assert.equal(response.headers.get("X-Lilyco-Delivery"), "worker");
});

test("subscription UI and tutorial use the same fresh SPA shell without forwarding query strings", async () => {
  for (const path of ["/account/", "/setup/", "/setup/?case=paused", "/?setup=verge", "/?from=app"]) {
    const res = await worker.fetch(new Request(origin + path, { headers: { "CF-IPCountry": "CN" } }), {
      ASSETS: {
        fetch: async (req) => {
          assert.equal(req.url, origin + "/");
          return new Response(read("index.html"));
        },
      },
    });
    assert.equal(
      res.headers.get("Cache-Control"),
      "private, max-age=60, stale-while-revalidate=600",
    );
    assert.match(await res.text(), /tcloudbaseapp\.com\/account\/assets\/index-[\w-]+\.js/);
  }
  // Non-CN visitors keep same-origin fingerprinted chunks.
  const res = await worker.fetch(new Request(origin + "/account/", { headers: { "CF-IPCountry": "US" } }), {
    ASSETS: { fetch: async () => new Response(read("index.html")) },
  });
  assert.match(await res.text(), /src="\/assets\/index-[\w-]+\.js"/);
});

test("same-origin shell preloads only selected route dependencies", async () => {
  const env = { ASSETS: { fetch: async () => new Response(read("index.html")) } };
  const res = await worker.fetch(new Request(origin + "/account/"), env);
  const html = await res.text();
  assert.match(html, /src="\/assets\/index-[\w-]+\.js"/);
  assert.equal(html.match(/const files=/g)?.length, 1);
  const routes = JSON.parse(html.match(/const files=(.*);/)[1]);
  for (const key of ["main", "Portal", "Tutorial"]) {
    assert.ok(routes[key].some((file) => file.startsWith("/assets/" + key + "-")));
    assert.ok(!routes[key].some((file) => file.includes("Admin")));
    for (const file of routes[key]) assert.ok(read(file.slice(1)).length);
  }
});

test("campus and market preserve security policies and static release paths", async () => {
  const env = {
    ASSETS: { fetch: async (req) => new Response(new URL(req.url).pathname) },
  };
  const market = await worker.fetch(new Request(origin + "/market/"), env);
  assert.match(
    market.headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
  assert.equal(market.headers.get("cache-control"), "no-cache, no-transform");
  for (const page of ["account", "referral", "routes"]) {
    const response = await worker.fetch(
      new Request(origin + "/campus/" + page + ".html"),
      env,
    );
    assert.equal(response.headers.get("x-frame-options"), "SAMEORIGIN");
    assert.equal(await response.text(), "/campus/" + page + "/");
    assert.equal(
      read("campus/" + page + "/index.html"),
      readFileSync(
        new URL("./public/campus/" + page + ".html", import.meta.url),
        "utf8",
      ),
    );
  }
  const { releases } = await import("./downloads.mjs");
  assert.ok(
    [...releases].some(
      ([path, entry]) =>
        read("campus/index.html").includes(path) &&
        read("campus/index.html").includes(entry.key.replace(/^campus\//, "").replace(/\.apk$/, "")),
    ),
  );
  const config = JSON.parse(
    readFileSync(new URL("./wrangler.json", import.meta.url)),
  );
  // Since the /downloads/ center, releases rely on the catch-all
  // https://lilyco42.top/* Worker route instead of per-file routes.
  assert.ok(config.routes.some((r) => r.pattern === origin + "/*"));
  for (const path of releases.keys())
    assert.ok(path.startsWith("/downloads/") || path.startsWith("/campus/") || path.startsWith("/lyco/"));
});

test("APK ranges use pinned objects, unknown downloads and missing objects fall back", async (t) => {
  const { releases } = await import("./downloads.mjs");
  const [path, entry] = [...releases][0];
  const back = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("origin"),
  );
  const env = {
    DOWNLOADS: {
      get: async (key) =>
        key === entry.key
          ? {
              size: 8,
              body: "abc",
              httpEtag: '"etag"',
              range: { offset: 2, length: 3 },
            }
          : null,
    },
  };
  const res = await worker.fetch(
    new Request(origin + path, { headers: { Range: "bytes=2-4" } }),
    env,
  );
  assert.equal(res.status, 206);
  assert.equal(res.headers.get("content-range"), "bytes 2-4/8");
  assert.equal(await res.text(), "abc");
  assert.equal(back.mock.callCount(), 0);
  for (const url of [path, "/campus/unlisted.apk"]) {
    const res = await worker.fetch(new Request(origin + url), {
      DOWNLOADS: { get: async () => null },
    });
    assert.equal(await res.text(), "origin");
  }
});

test("campus v2.5.3 APK always serves raw identity bytes even with gzip/zstd Accept-Encoding", async () => {
  const { releases } = await import("./downloads.mjs");
  const entry = releases.get("/campus/PaDouBuPao-v2.5.3-arm64-v8a.apk");
  assert.ok(entry);
  assert.equal(entry.zst, undefined);
  assert.equal(entry.gz, undefined);
  let requestedKey = null;
  const res = await worker.fetch(
    new Request(origin + "/campus/PaDouBuPao-v2.5.3-arm64-v8a.apk", {
      headers: { "Accept-Encoding": "gzip, deflate, br, zstd" },
    }),
    {
      DOWNLOADS: {
        get: async (key) => {
          requestedKey = key;
          return {
            size: 4,
            body: "PK\x03\x04",
            httpEtag: '"raw-apk"',
            httpMetadata: { contentType: "application/octet-stream" },
          };
        },
      },
    },
  );
  assert.equal(requestedKey, entry.key);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "application/vnd.android.package-archive");
  assert.equal(res.headers.get("Content-Encoding"), null);
  assert.equal(res.headers.get("Accept-Ranges"), "bytes");
  assert.equal(res.headers.get("X-Lilyco-Encoding"), "identity");
  assert.equal(await res.text(), "PK\x03\x04");
});
