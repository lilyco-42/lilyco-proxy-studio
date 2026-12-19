const pages = new Set([
  "/",
  "/apps/zh/",
  "/apps/en/",
  "/sitemap.xml",
  "/robots.txt",
  "/assets/lilyco-icon.png",
  "/llms.txt",
  "/account/",
  "/market/",
]);
const asset = /^\/(?:market\/)?assets\/[\w-]+-[\w-]{8,}\.(js|css|png)$/;

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    const immutable = asset.test(pathname);
    // The account SPA reads ?from= and its route from the URL, so its page
    // paths are served the index; its asset paths are served from /assets,
    // where the build places them (the index references ./assets/...).
    const accountAsset = pathname.startsWith("/account/assets/")
      ? pathname.replace("/account/assets/", "/assets/")
      : null;
    if (["GET", "HEAD"].includes(request.method) && accountAsset) {
      const target = new URL(accountAsset, request.url);
      const response = await env.ASSETS.fetch(new Request(target, request));
      const output = new Response(response.body, response);
      output.headers.set("Cache-Control", response.ok ? "public, max-age=31536000, immutable" : "no-cache");
      return output;
    }
    const accountPage = pathname === "/account" || pathname === "/account/";
    // The SPA moves /account/?from=x to /?from=x#/home, so the root with a
    // query string is a page too, not an origin request.
    const queryPage = pathname === "/" && search !== "";
    if (["GET", "HEAD"].includes(request.method) && (accountPage || queryPage)) {
      const index = new URL("/", request.url);
      const response = await env.ASSETS.fetch(new Request(index, request));
      const output = new Response(response.body, response);
      output.headers.set("X-Lilyco-Delivery", "worker");
      output.headers.set("X-Content-Type-Options", "nosniff");
      output.headers.set("X-Frame-Options", "DENY");
      output.headers.set("Referrer-Policy", "no-referrer");
      output.headers.set("Cache-Control", "no-cache");
      return output;
    }
    if (
      !["GET", "HEAD"].includes(request.method) ||
      search ||
      (!pages.has(pathname) && !immutable)
    )
      return fetch(request);

    const response = await env.ASSETS.fetch(request);
    // Older browser tabs and pinned Studio releases can still need origin chunks.
    if (response.status === 404) return fetch(request);
    const output = new Response(response.body, response);
    output.headers.set("X-Lilyco-Delivery", "worker");
    output.headers.set("X-Content-Type-Options", "nosniff");
    output.headers.set("X-Frame-Options", "DENY");
    output.headers.set("Referrer-Policy", "no-referrer");
    output.headers.set(
      "Cache-Control",
      immutable && response.ok
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    );
    return output;
  },
};
