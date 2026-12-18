const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const host = process.env.PORTAL_LIVE === "1" ? "https://lilyco42.top" : "http://127.0.0.1:48913";
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-proxy-server"],
  });
  try {
    const failures = new Set();
    for (const locale of ["en", "zh-CN"])
      for (const colorScheme of ["dark", "light"]) {
        const page = await browser.newPage({
          locale,
          colorScheme,
          reducedMotion: "reduce",
        });
        page.setDefaultTimeout(7000);
        for (const path of ["/", "/apps/" + locale.slice(0, 2) + "/"]) {
          await page.goto(host + path);
          await page.waitForSelector("main");
          assert.equal(await page.locator("html").getAttribute("lang"), locale);
          for (const width of [320, 390, 768, 1440]) {
            await page.setViewportSize({ width, height: 900 });
            assert.ok(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
              path + locale + width,
            );
          }
          await page.addScriptTag({
            path: require.resolve("axe-core/axe.min.js"),
          });
          const violations = await page.evaluate(async () =>
            (
              await axe.run({
                runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
              })
            ).violations.map((v) => [
              v.id,
              v.nodes[0].target,
              v.nodes[0].failureSummary,
            ]),
          );
          violations.forEach((v) => failures.add(JSON.stringify(v)));
          if (path === "/") {
            await page.keyboard.press("Tab");
            assert.ok(await page.locator(".lp-skip:focus").count());
            await page.keyboard.press("Enter");
            const input = page.locator(".lp-search input");
            assert.ok(await page.locator(".lp-search input:focus").count());
            await input.fill("moji");
            await page.waitForSelector(".lp-grid a");
            assert.equal(await page.locator(".lp-grid a").count(), 1);
            await input.press("Escape");
            assert.equal(await input.inputValue(), "");
          }
        }
        await page.close();
      }
    const plain = await browser.newPage({ javaScriptEnabled: false });
    await plain.goto(host);
    const body = await plain.locator("body").innerText();
    const description = await plain.locator('meta[name="description"]').getAttribute("content");
    assert.ok(description && body.includes(description));
    assert.doesNotMatch(body, /正在载入|重新加载/);
    assert.equal(await plain.locator('link[rel="icon"]').getAttribute("href"),
      "https://lilyco42.top/assets/lilyco-icon.png");
    await plain.locator('a[href="/apps/en/"]').click();
    assert.equal(await plain.locator("article a").count(), 3);
    assert.deepEqual([...failures], []);
    console.log(
      "Portal: bilingual, light/dark, four widths, keyboard, no JS and axe passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
