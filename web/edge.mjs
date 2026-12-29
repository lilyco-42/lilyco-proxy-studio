import { publicAPI, refreshCatalog } from "./public-api.mjs";
import { releases, download, downloadManifest, appLatestManifest } from "./downloads.mjs";
const pages = new Set([
  "/market/",
  "/campus/",
  "/campus/account.html",
  "/campus/referral.html",
  "/campus/routes.html",
  "/campus/routes.css",
  "/campus/account.css",
  "/campus/account.js",
  "/",
  "/ai/",
  "/apps/zh/",
  "/apps/en/",
  "/guides/",
  "/guides/ai-proxy/",
  "/guides/ai-steam-pricing/",
  "/guides/chatgpt-claude-fix/",
  "/guides/clash-ai-routing/",
  "/guides/moji-manga/",
  "/guides/lyco-music/",
  "/guides/lilyco-app/",
  "/guides/ai-studio/",
  "/guides/topup-membership/",
  "/guides/market-campus/",
  "/guides/developer-api/",
  "/sitemap.xml",
  "/robots.txt",
  "/assets/lilyco-icon.png",
  "/llms.txt",
  "/account/",
  "/setup/",
  "/downloads/",
  "/market/",
]);
const asset = /^\/(?:market\/)?assets\/[\w-]+-[\w-]{8,}\.(js|css|png)$/;
// Tencent CloudBase static hosting (ap-shanghai, Tencent CDN domestic) mirrors
// the hashed Vite chunks; sync-cloudbase.mjs uploads them before each deploy.
const CDN_ASSETS = "https://lilyco-d3gxcay0md44930a2-1542625266.tcloudbaseapp.com/account/assets/";
const rewriteHtml = (html, assetBase) =>
  html.replaceAll("./assets/", assetBase);

export default {
  async scheduled(_event, env) {
    await refreshCatalog(env);
  },
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    if (
      !search &&
      ["GET", "HEAD"].includes(request.method) &&
      pathname.startsWith("/api/v1/")
    )
      return publicAPI(request, env, pathname);
    if (["GET", "HEAD"].includes(request.method)) {
      if (
        !search &&
        (pathname === "/market" ||
          pathname === "/campus" ||
          pathname === "/downloads" ||
          pathname === "/setup" ||
          pathname === "/ai" ||
          pathname === "/guides" ||
          /^\/guides\/(ai-proxy|ai-steam-pricing|chatgpt-claude-fix|clash-ai-routing|moji-manga|lyco-music|lilyco-app|ai-studio|topup-membership|market-campus|developer-api)$/.test(pathname))
      )
        return Response.redirect(new URL(pathname + "/", request.url), 308);
      if (pathname === "/downloads/manifest.json")
        return downloadManifest(request);
      if (pathname === "/downloads/app-latest.json")
        return appLatestManifest(request);
      const campusShort = pathname.match(/^\/campus\/(routes|account|referral)\/?$/);
      if (campusShort)
        return Response.redirect(
          new URL(`/campus/${campusShort[1]}.html${search}`, request.url),
          308,
        );
      if (releases.has(pathname))
        return download(request, env.DOWNLOADS, releases.get(pathname));
    }
    const immutable = asset.test(pathname);
    // The account SPA reads ?from= and its route from the URL, so its page
    // paths are served the index; its asset paths are served from /assets,
    // where the build places them (the index references ./assets/...).
    const subSpaAsset = pathname.startsWith("/account/assets/")
      ? pathname.replace("/account/assets/", "/assets/")
      : pathname.startsWith("/setup/assets/")
        ? pathname.replace("/setup/assets/", "/assets/")
        : pathname.startsWith("/downloads/assets/")
          ? pathname.replace("/downloads/assets/", "/assets/")
          : null;
    if (["GET", "HEAD"].includes(request.method) && subSpaAsset) {
      const target = new URL(subSpaAsset, request.url);
      const response = await env.ASSETS.fetch(new Request(target, request));
      const output = new Response(response.body, response);
      output.headers.set("Cache-Control", response.ok ? "public, max-age=31536000, immutable" : "no-cache");
      return output;
    }
    const accountPage = pathname === "/account" || pathname === "/account/";
    const setupPage = pathname === "/setup" || pathname === "/setup/";
    const downloadsPage = pathname === "/downloads" || pathname === "/downloads/";
    // The SPA moves /account/?from=x to /?from=x#/home, so the root with a
    // query string is a page too, not an origin request.
    const queryPage = pathname === "/" && search !== "";
    if (["GET", "HEAD"].includes(request.method) && (accountPage || setupPage || downloadsPage || queryPage || pathname === "/")) {
      const index = new URL("/", request.url);
      const response = await env.ASSETS.fetch(new Request(index, request));
      // Serve fingerprinted chunks from the same origin (Cloudflare Worker ASSETS)
      // for all regions so hashed builds never 404 on an unsynced external CDN.
      const rawCountry = String(
        request.cf?.country || request.headers.get("CF-IPCountry") || "",
      ).toUpperCase();
      const region = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : "ZZ";
      const origEtag = response.headers.get("ETag");
      const etag = origEtag
        ? `W/"${origEtag.replace(/^W\//, "").replace(/^"|"$/g, "")}-${region}"`
        : null;
      if (etag && request.headers.get("If-None-Match") === etag) {
        return new Response(null, {
          status: 304,
          headers: {
            ETag: etag,
            "Cache-Control": "private, max-age=60, stale-while-revalidate=600",
            "X-Lilyco-Delivery": "worker",
          },
        });
      }
      // Mainland visitors load hashed chunks from Tencent CloudBase (Shanghai
      // CDN, ~0.17s vs ~0.9s same-origin Cloudflare); sync-cloudbase.mjs
      // uploads and verifies every referenced chunk before each wrangler deploy.
      const assetBase = region === "CN" ? CDN_ASSETS : "/assets/";
      let body = rewriteHtml(await response.text(), assetBase)
        .replaceAll("https://lilyco42.top/assets/lilyco-icon.png", assetBase + "lilyco-icon.png")
        .replace(
          "</head>",
        `<meta name="lyco-region" content="${region}" /></head>`,
      );
      if (setupPage) {
        const t = "Lilyco 专线与客户端使用教程 · ChatGPT/Claude/Gemini 加速 & Clash/Shadowrocket 配置 | Lilyco";
        const d = "1 分钟图文配置教程：下载 Lilyco Link 一键代理免配置直连 ChatGPT / Claude / Gemini / Cursor，或导入 Clash Verge、sing-box、Shadowrocket。";
        body = body
          .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
          .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="https://lilyco42.top/setup/">')
          .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${d}">`)
          .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${t}">`)
          .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${d}">`)
          .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://lilyco42.top/setup/">');
      } else if (downloadsPage) {
        const t = "Lilyco 官方资源下载中心 · Android / Windows / macOS / Linux 客户端与 Lilyco Link 一键代理";
        const d = "官方下载 Lilyco App v0.5.2（手机/桌面端悬浮歌词）与 Lilyco Link v0.9.10 一键代理客户端，国内自动分流夸克网盘满速下载，海外提供 R2 与 GitHub 直链。";
        body = body
          .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
          .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="https://lilyco42.top/downloads/">')
          .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${d}">`)
          .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${t}">`)
          .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${d}">`)
          .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://lilyco42.top/downloads/">');
      } else if (accountPage || queryPage) {
        body = body.replace(
          "</head>",
          '<meta name="robots" content="noindex, nofollow" /></head>',
        );
        if (accountPage) {
          body = body.replace(
            /<link rel="canonical" href="[^"]*">/,
            '<link rel="canonical" href="https://lilyco42.top/account/">',
          );
        }
      }
      const output = new Response(request.method === "HEAD" ? null : body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
      if (accountPage || queryPage) {
        output.headers.set("X-Robots-Tag", "noindex, nofollow");
      }
      if (etag) output.headers.set("ETag", etag);
      else output.headers.delete("ETag");
      output.headers.set("Content-Length", String(new TextEncoder().encode(body).length));
      output.headers.set("X-Lilyco-Delivery", "worker");
      output.headers.set("X-Content-Type-Options", "nosniff");
      output.headers.set("X-Frame-Options", "DENY");
      output.headers.set("Referrer-Policy", "no-referrer");
    if (
      pathname === "/campus/routes.html" ||
      pathname === "/campus/account.html" ||
      pathname === "/campus/referral.html"
    ) {
      output.headers.set("X-Robots-Tag", "noindex, nofollow");
    }
      output.headers.set("Cache-Control", "private, max-age=60, stale-while-revalidate=600");
      return output;
    }
    const campusPageWithQuery =
      search &&
      [
        "/campus/",
        "/campus/routes.html",
        "/campus/account.html",
        "/campus/referral.html",
      ].includes(pathname);
    if (
      !["GET", "HEAD"].includes(request.method) ||
      (search && !campusPageWithQuery) ||
      (!pages.has(pathname) && !immutable)
    )
      return fetch(request);

    // Workers Assets canonicalizes .html URLs. Serve the legacy public
    // filenames from internal directory indexes without a browser redirect.
    const campus = pathname.startsWith("/campus/");
    const market = pathname.startsWith("/market/");
    const assetPath =
      campus && pathname.endsWith(".html")
        ? pathname.slice(0, -5) + "/"
        : pathname;
    const source =
      assetPath !== pathname || campusPageWithQuery
        ? new Request(new URL(assetPath, request.url), request)
        : request;
    const response = await env.ASSETS.fetch(source);
    // Older browser tabs and pinned Studio releases can still need origin chunks.
    if (response.status === 404) return fetch(request);
    const output = new Response(response.body, response);
    output.headers.set("X-Lilyco-Delivery", "worker");
    output.headers.set("X-Content-Type-Options", "nosniff");
    output.headers.set("X-Frame-Options", campus ? "SAMEORIGIN" : "DENY");
    if (market)
      output.headers.set(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
      );
    output.headers.set("Referrer-Policy", "no-referrer");
    if (
      pathname === "/campus/routes.html" ||
      pathname === "/campus/account.html" ||
      pathname === "/campus/referral.html"
    ) {
      output.headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    output.headers.set(
      "Cache-Control",
      immutable && response.ok
        ? "public, max-age=31536000, immutable"
        : market
          ? "no-cache, no-transform"
          : "no-cache",
    );
    return output;
  },
};
