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
    const errors = [];
    for (const locale of ["zh-CN", "en"]) {
      const p = await browser.newPage({ locale, reducedMotion: "reduce" });
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(12000);
      const trigger = p.locator(".lc-trigger");
      const field = p.locator("dialog[open] [cmdk-input]");
      await p.goto(origin, { waitUntil: "domcontentloaded" });
      await trigger.waitFor();
      for (const width of [320, 390, 768, 1024, 1280, 1440]) {
        await p.setViewportSize({ width, height: 900 });
        await trigger.click();
        await field.waitFor();
        assert.ok(
          await p.evaluate(() =>
            [
              document.documentElement,
              document.querySelector("dialog[open]"),
            ].every((el) => el.scrollWidth <= el.clientWidth + 1),
          ),
          locale + " " + width,
        );
        await p.keyboard.press("Escape");
        await field.waitFor({ state: "hidden" });
        assert.ok(await trigger.evaluate((e) => e === document.activeElement));
      }
      await p.keyboard.press("Control+k");
      await field.fill(locale === "en" ? "钱包" : "wallet");
      await p.keyboard.press("Enter");
      await p.waitForURL("**/#/wallet");
      await p.locator("header h1").waitFor();
      await p.keyboard.press("Meta+k");
      await field.fill("nodes");
      await p.keyboard.press("Enter");
      await p.waitForURL("**/#/nodes");
      await trigger.click();
      assert.equal(
        await p.locator('dialog[open] [data-value*="admin"]').count(),
        0,
      );
      await field.fill("tutorial");
      await p.keyboard.press("Enter");
      await p.waitForURL("**/?setup=verge");
      await trigger.click();
      await field.fill("theme");
      await p.keyboard.press("Enter");
      await p.locator('.tutorial[data-mode="dark"]').waitFor();
      await p.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      "Portal, wallet, nodes, tutorial: search, focus, shortcuts and theme OK",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
