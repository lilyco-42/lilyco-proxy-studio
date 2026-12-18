const { chromium } = require("playwright-core");
const { readFileSync } = require("node:fs");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const hash = (b) => createHash("sha256").update(b).digest("hex");
(async () => {
  const { releases } = await import("../web/downloads.mjs");
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-proxy-server"],
  });
  try {
    const page = await browser.newPage({ locale: "zh-CN" });
    await page.goto("https://lilyco42.top/", { waitUntil: "domcontentloaded" });
    async function check(path, method = "GET", range) {
      return page.evaluate(
        async ({ path, method, range }) => {
          const response = await fetch(path, {
            method,
            cache: "no-store",
            headers: range ? { Range: range } : {},
          });
          const bytes = await response.arrayBuffer();
          return {
            status: response.status,
            source: response.headers.get("x-lilyco-delivery"),
            size: response.headers.get("content-length"),
            range: response.headers.get("content-range"),
            csp: response.headers.get("content-security-policy"),
            frame: response.headers.get("x-frame-options"),
            sha: [
              ...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
            ]
              .map((x) => x.toString(16).padStart(2, "0"))
              .join(""),
            length: bytes.byteLength,
          };
        },
        { path, method, range },
      );
    }
    for (const path of [
      "/market/",
      "/campus/",
      "/campus/account.html",
      "/campus/routes.html",
      "/campus/referral.html",
      "/campus/account.js",
      "/campus/account.css",
      "/campus/routes.css",
    ]) {
      const r = await check(path);
      console.log(path, r.status, r.source, r.frame);
      assert.equal(r.status, 200);
      assert.equal(r.source, "worker");
      const file = path.endsWith("/")
        ? path + "index.html"
        : path.replace(".html", "/index.html");
      assert.equal(
        r.sha,
        hash(readFileSync(__dirname + "/../web/dist-edge" + file)),
      );
      assert.equal(r.frame, path === "/market/" ? "DENY" : "SAMEORIGIN");
      if (path === "/market/") assert.match(r.csp, /frame-ancestors 'none'/);
    }
    await Promise.all(
      [...releases].map(async ([path, expected]) => {
        const head = await check(path, "HEAD");
        const part = await check(path, "GET", "bytes=0-1023");
        console.log(path, head.status, head.source, part.status, part.range);
        assert.equal(head.source, "worker-r2");
        assert.equal(head.status, 200);
        assert.equal(part.status, 206);
        assert.equal(part.source, "worker-r2");
        assert.equal(part.length, 1024);
        assert.equal(part.range, "bytes 0-1023/" + head.size);
        const full = await check(path);
        assert.equal(full.status, 200);
        assert.equal(full.source, "worker-r2");
        assert.equal(full.sha, expected);
        console.log(path, "SHA-256 OK");
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
