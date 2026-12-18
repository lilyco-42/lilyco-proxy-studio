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
]);
const asset = /^\/(?:market\/)?assets\/[\w-]+-[\w-]{8,}\.(js|css|png)$/;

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
    if (!search && ["GET", "HEAD"].includes(request.method)) {
      if (pathname === "/market" || pathname === "/campus")
        return Response.redirect(new URL(pathname + "/", request.url), 308);
      if (releases.has(pathname))
        return download(request, env.DOWNLOADS, releases.get(pathname));
    }
    const immutable = asset.test(pathname);
    if (
      !["GET", "HEAD"].includes(request.method) ||
      search ||
      (!pages.has(pathname) && !immutable)
    )
      return fetch(request);

    // Workers Assets canonicalizes .html URLs. Serve the legacy public
    // filenames from internal directory indexes without a browser redirect.
    const campus = pathname.startsWith("/campus/");
    const market = pathname.startsWith("/market/");
    const source =
      campus && pathname.endsWith(".html")
        ? new Request(
            new URL(pathname.slice(0, -5) + "/", request.url),
            request,
          )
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
