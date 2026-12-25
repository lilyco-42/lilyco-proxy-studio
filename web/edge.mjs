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
  "/apps/zh/",
  "/apps/en/",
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
      if (!search && (pathname === "/market" || pathname === "/campus" || pathname === "/downloads"))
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
      const body = rewriteHtml(await response.text(), assetBase)
        .replaceAll("https://lilyco42.top/assets/lilyco-icon.png", assetBase + "lilyco-icon.png")
        .replace(
          "</head>",
        `<meta name="lyco-region" content="${region}" /></head>`,
      );
      const output = new Response(request.method === "HEAD" ? null : body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
      if (etag) output.headers.set("ETag", etag);
      else output.headers.delete("ETag");
      output.headers.set("Content-Length", String(new TextEncoder().encode(body).length));
      output.headers.set("X-Lilyco-Delivery", "worker");
      output.headers.set("X-Content-Type-Options", "nosniff");
      output.headers.set("X-Frame-Options", "DENY");
      output.headers.set("Referrer-Policy", "no-referrer");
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
