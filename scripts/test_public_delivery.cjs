const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const origin =
  process.env.PORTAL_LIVE === "1"
    ? "https://lilyco42.top"
    : "http://127.0.0.1:48913";
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-proxy-server"],
  });
  try {
    const p = await browser.newPage({ locale: "zh-CN" });
    const seen = [];
    p.on("response", (r) => {
      const { pathname, origin: host } = new URL(r.url());
      if (host !== origin || pathname.startsWith("/cdn-cgi/")) return;
      if (
        pathname.startsWith("/api/") ||
        pathname.startsWith("/wallet-api/") ||
        pathname === "/" ||
        pathname.startsWith("/assets/")
      )
        seen.push([pathname, r.status(), r.headers()["x-lilyco-delivery"]]);
    });
    for (const [page, endpoints] of [
      ["resources", ["account/session"]],
      ["nodes", ["announcements", "nodes"]],
      ["vpn/plans", ["announcements", "plans"]],
      ["memberships", ["ecosystem/catalog"]],
      ["wallet", []],
      ["resources", ["account/session"]],
    ]) {
      seen.length = 0;
      const expected = endpoints.map((name) =>
        p.waitForResponse(origin + "/api/v1/" + name),
      );
      await p.goto(origin + "/#/" + page, { waitUntil: "domcontentloaded" });
      await p.locator(".studio-topbar").waitFor();
      await Promise.all(expected);
      // Wrangler development connections can stay open after the app settles.
      await p.waitForTimeout(500);
      const api = seen.filter(
        ([path]) => path.startsWith("/api/") || path.startsWith("/wallet-api/"),
      );
      console.log(page, JSON.stringify(api));
      assert.deepEqual(
        api.map(([path]) => path).sort(),
        endpoints.map((x) => "/api/v1/" + x),
      );
      for (const [path, status, delivery] of seen) {
        assert.equal(
          status,
          path === "/api/v1/account/session" ? 401 : 200,
          path,
        );
        assert.equal(delivery, "worker", path);
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
