import { publicAPI, refreshCatalog } from "./public-api.mjs";
import { releases, download } from "./downloads.mjs";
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
  "/market/",
]);
const asset = /^\/(?:market\/)?assets\/[\w-]+-[\w-]{8,}\.(js|css|png)$/;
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
      if (!search && (pathname === "/market" || pathname === "/campus"))
        return Response.redirect(new URL(pathname + "/", request.url), 308);
      const campusShort = pathname.match(/^\/campus\/(routes|account|referral)\/?$/);
      if (campusShort)
        return Response.redirect(
          new URL(`/campus/${campusShort[1]}.html${search}`, request.url),
          308,
        );
      if (!search && releases.has(pathname))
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
    // The SPA moves /account/?from=x to /?from=x#/home, so the root with a
    // query string is a page too, not an origin request.
    const queryPage = pathname === "/" && search !== "";
    if (["GET", "HEAD"].includes(request.method) && (accountPage || setupPage || queryPage || pathname === "/")) {
      const index = new URL("/", request.url);
      const response = await env.ASSETS.fetch(new Request(index, request));
      // Serve fingerprinted chunks from the same origin (Cloudflare Worker ASSETS)
      // for all regions so hashed builds never 404 on an unsynced external CDN.
      const rawCountry = String(request.cf?.country || "").toUpperCase();
      const region = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : "ZZ";
      const body = rewriteHtml(await response.text(), "/assets/").replace(
        "</head>",
        `<meta name="lyco-region" content="${region}" /></head>`,
      );
      const output = new Response(request.method === "HEAD" ? null : body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
      output.headers.delete("ETag");
      output.headers.set("Content-Length", String(new TextEncoder().encode(body).length));
      output.headers.set("X-Lilyco-Delivery", "worker");
      output.headers.set("X-Content-Type-Options", "nosniff");
      output.headers.set("X-Frame-Options", "DENY");
      output.headers.set("Referrer-Policy", "no-referrer");
      output.headers.set("Cache-Control", "no-cache");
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
