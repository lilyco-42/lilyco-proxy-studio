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
  "/hub/",
  "/ai/",
  "/tools/",
  "/games/",
  "/llm/",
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
const cursorAsset = /^\/cursors\/[a-z0-9_]+\.png$/;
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
    const url = new URL(request.url);
    const { pathname, search } = url;
    if (request.method === "GET" && pathname === "/api/v1/tools/bili-cover") {
      const raw = String(url.searchParams.get("bvid") || url.searchParams.get("url") || "").trim();
      const m = raw.match(/BV[0-9A-Za-z]{10}/);
      if (!m) {
        return new Response(JSON.stringify({ ok: false, message: "请输入有效的 B 站 BV 号或视频链接" }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      try {
        const bvid = m[0];
        const hdrs = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "application/json, text/html;q=0.9",
          "Accept-Language": "zh-CN,zh;q=0.9",
          Referer: `https://www.bilibili.com/video/${bvid}`,
        };
        let out = null;
        try {
          const res = await fetch(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, {
            headers: hdrs,
            signal: AbortSignal.timeout(6000),
          });
          if (res.ok && res.headers.get("content-type")?.includes("json")) {
            const data = await res.json();
            if (data?.code === 0 && data?.data?.pic) {
              const d = data.data;
              out = {
                ok: true,
                bvid: d.bvid || bvid,
                title: d.title || "",
                pic: String(d.pic).replace(/^http:\/\//i, "https://"),
                owner_name: d.owner?.name || "",
                view: Number(d.stat?.view || 0),
                like: Number(d.stat?.like || 0),
                coin: Number(d.stat?.coin || 0),
                favorite: Number(d.stat?.favorite || 0),
                desc: String(d.desc || "").slice(0, 600),
              };
            }
          }
        } catch {
          /* fall through to HTML metadata extractor */
        }
        if (!out) {
          for (const pageUrl of [`https://m.bilibili.com/video/${bvid}`, `https://www.bilibili.com/video/${bvid}`]) {
            try {
              const pageRes = await fetch(pageUrl, {
                headers: {
                  "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
                  "Accept-Language": "zh-CN,zh;q=0.9",
                },
                signal: AbortSignal.timeout(7000),
              });
              if (!pageRes.ok) continue;
              const html = await pageRes.text();
              const picMatch =
                html.match(/<meta[^>]+(?:property|itemprop)=["'](?:og:image|image)["'][^>]+content=["']([^"']+)["']/i) ||
                html.match(/"pic"\s*:\s*"(https?:\\?\/\\?\/i\d\.hdslb\.com[^"]+)"/i);
              if (!picMatch) continue;
              const pic = picMatch[1]
                .replaceAll("\\u002F", "/")
                .replaceAll("\\/", "/")
                .replace(/^\/\//, "https://")
                .replace(/^http:\/\//i, "https://")
                .split("@")[0];
              const titleMatch =
                html.match(/<meta[^>]+(?:property|itemprop)=["'](?:og:title|name)["'][^>]+content=["']([^"']+)["']/i) ||
                html.match(/<title[^>]*>([^<]+)<\/title>/i);
              const ownerMatch = html.match(/"owner"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"/);
              const statMatch = html.match(/"stat"\s*:\s*\{[^}]*"view"\s*:\s*(\d+)[^}]*"like"\s*:\s*(\d+)[^}]*"coin"\s*:\s*(\d+)[^}]*"favorite"\s*:\s*(\d+)/);
              out = {
                ok: true,
                bvid,
                title: (titleMatch?.[1] || bvid).replace(/_哔哩哔哩.*$/i, "").trim(),
                pic,
                owner_name: ownerMatch?.[1] || "",
                view: Number(statMatch?.[1] || 0),
                like: Number(statMatch?.[2] || 0),
                coin: Number(statMatch?.[3] || 0),
                favorite: Number(statMatch?.[4] || 0),
                desc: "",
              };
              break;
            } catch {
              /* try next */
            }
          }
        }
        if (!out) {
          return new Response(JSON.stringify({ ok: false, message: "未找到该视频或 B 站接口暂限流，请稍后重试" }), {
            status: 404,
            headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        return new Response(JSON.stringify(out), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return new Response(JSON.stringify({ ok: false, message: "B 站接口暂时超时，请稍后重试" }), {
          status: 502,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
    }
    if (request.method === "GET" && pathname === "/api/v1/tools/bili-img") {
      const target = String(url.searchParams.get("url") || "").trim().replace(/^http:\/\//i, "https://");
      if (!/^https:\/\/i[0-9]\.hdslb\.com\/bfs\/[A-Za-z0-9_./@-]+$/.test(target)) {
        return new Response("invalid image host", { status: 400 });
      }
      try {
        const imgRes = await fetch(target, {
          headers: { Referer: "https://www.bilibili.com/", "User-Agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(8000),
        });
        if (!imgRes.ok) return new Response("upstream error", { status: 502 });
        return new Response(imgRes.body, {
          status: 200,
          headers: {
            "Content-Type": imgRes.headers.get("Content-Type") || "image/jpeg",
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return new Response("upstream timeout", { status: 502 });
      }
    }
    if (request.method === "GET" && pathname === "/api/v1/tools/hok-heroes") {
      try {
        const res = await fetch("https://pvp.qq.com/web201605/js/herolist.json", {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            Referer: "https://pvp.qq.com/web201605/herolist.shtml",
          },
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = await res.json();
        const heroes = (Array.isArray(raw) ? raw : []).map((h) => {
          const skins = String(h.skin_name || h.title || "")
            .split("|")
            .map((s) => s.trim())
            .filter(Boolean);
          return {
            id: Number(h.ename),
            name: String(h.cname || "").trim(),
            title: String(h.title || "").trim(),
            role: Number(h.hero_type || 0),
            role2: Number(h.hero_type2 || 0),
            skins: skins.length ? skins : [String(h.title || "经典皮肤").trim()],
          };
        }).filter((h) => h.id && h.name);
        const totalSkins = heroes.reduce((acc, h) => acc + h.skins.length, 0);
        return new Response(
          JSON.stringify({ ok: true, total_heroes: heroes.length, total_skins: totalSkins, heroes }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "public, max-age=21600",
              "Access-Control-Allow-Origin": "*",
              "X-Content-Type-Options": "nosniff",
            },
          },
        );
      } catch {
        return new Response(JSON.stringify({ ok: false, message: "王者荣耀官方英雄数据暂不可用，请稍后重试" }), {
          status: 502,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
    }
    if (request.method === "GET" && pathname === "/api/v1/tools/hok-img") {
      const target = String(url.searchParams.get("url") || "").trim().replace(/^http:\/\//i, "https://");
      if (!/^https:\/\/game\.gtimg\.cn\/images\/yxzj\/img201606\/[A-Za-z0-9_./-]+\.(jpg|jpeg|png|webp)$/.test(target)) {
        return new Response("invalid image host", { status: 400 });
      }
      try {
        const imgRes = await fetch(target, {
          headers: { Referer: "https://pvp.qq.com/", "User-Agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(8000),
        });
        if (!imgRes.ok) return new Response("upstream error", { status: 502 });
        return new Response(imgRes.body, {
          status: 200,
          headers: {
            "Content-Type": imgRes.headers.get("Content-Type") || "image/jpeg",
            "Cache-Control": "public, max-age=86400",
            "Access-Control-Allow-Origin": "*",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return new Response("upstream timeout", { status: 502 });
      }
    }
    if (request.method === "GET" && pathname === "/api/v1/tools/arknights-operators") {
      const assetRes = await env.ASSETS.fetch(new Request(new URL("/cursors/arknights-operators.json", url)));
      if (!assetRes.ok) {
        return new Response(JSON.stringify({ ok: false, message: "明日方舟干员图鉴暂不可用" }), {
          status: 503,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      return new Response(assetRes.body, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=21600",
          "Access-Control-Allow-Origin": "*",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    if (request.method === "GET" && pathname === "/api/v1/tools/ak-img") {
      const target = String(url.searchParams.get("url") || "").trim().replace(/^http:\/\//i, "https://");
      const okHost =
        /^https:\/\/cdn\.lilyco42\.top\/assets\/char\/[A-Za-z0-9_.%/-]+\.png$/.test(target) ||
        /^https:\/\/cdn\.jsdelivr\.net\/gh\/yuanyan3060\/ArknightsGameResource@main\/(portrait|avatar)\/[A-Za-z0-9_.%/-]+\.png$/.test(target);
      if (!okHost) {
        return new Response("invalid image host", { status: 400 });
      }
      try {
        const imgRes = await fetch(target, {
          headers: { "User-Agent": "LilycoCursorStudio/1.0" },
          signal: AbortSignal.timeout(10000),
        });
        if (!imgRes.ok) return new Response("upstream error", { status: 502 });
        return new Response(imgRes.body, {
          status: 200,
          headers: {
            "Content-Type": imgRes.headers.get("Content-Type") || "image/png",
            "Cache-Control": "public, max-age=86400",
            "Access-Control-Allow-Origin": "*",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return new Response("upstream timeout", { status: 502 });
      }
    }
    if (pathname.startsWith("/api/v1/cursors/")) return fetch(request);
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
          pathname === "/hub" ||
          pathname === "/ai" ||
          pathname === "/tools" ||
          pathname === "/games" ||
          pathname === "/llm" ||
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
    const isCursorSprite = cursorAsset.test(pathname);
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
    const toolsPageWithQuery = search && ["/tools/", "/hub/", "/games/", "/llm/"].includes(pathname);
    if (
      !["GET", "HEAD"].includes(request.method) ||
      (search && !campusPageWithQuery && !toolsPageWithQuery) ||
      (!pages.has(pathname) && !immutable && !isCursorSprite)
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
      assetPath !== pathname || campusPageWithQuery || toolsPageWithQuery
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
        : isCursorSprite && response.ok
          ? "public, max-age=86400"
          : market
            ? "no-cache, no-transform"
            : "no-cache",
    );
    return output;
  },
};
