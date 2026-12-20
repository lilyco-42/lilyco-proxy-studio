const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const origin =
  process.env.PORTAL_LIVE === "1"
    ? "https://lilyco42.top"
    : "http://127.0.0.1:48913";
function luminance(css) {
  const [r, g, b] = css
    .match(/\d+/g)
    .map((n) => Number(n) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-proxy-server"],
  });
  try {
    const page = await browser.newPage({
      locale: "zh-CN",
      reducedMotion: "reduce",
    });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "星夜版首页" }).click();
    const backgrounds = new Set(),
      selections = new Set();
    for (const mode of ["dark", "light"]) {
      await page
        .locator(".lp .lyco-preferences select")
        .last()
        .selectOption(mode);
      for (const [i, tone] of ["dusk", "tide", "rose"].entries()) {
        await page.locator(".lp-swatches button").nth(i).click();
        await page.keyboard.press("Control+k");
        const menu = page.locator(
          `.lp[data-sky="${tone}"] dialog[open] .lc-menu[data-mode="${mode}"]`,
        );
        await menu.waitFor({ timeout: 5000 });
        const colors = await menu.evaluate((m) => {
          const item = getComputedStyle(
            m.querySelector('[cmdk-item][aria-selected="true"]'),
          );
          return [
            getComputedStyle(m).backgroundColor,
            item.backgroundColor,
            item.color,
            getComputedStyle(m.querySelector(".lc-icon")).color,
          ];
        });
        const [paper, soft, accent, icon] = colors;
        backgrounds.add(paper);
        selections.add(soft);
        assert.equal(icon, accent);
        const [low, high] = [soft, accent].map(luminance).sort((a, b) => a - b);
        const ratio = (high + 0.05) / (low + 0.05);
        console.log(mode, tone, colors.join(" "), ratio.toFixed(2));
        assert.ok(ratio >= 4.5);
        if (process.env.SKY_PREVIEW)
          await menu.screenshot({
            path: process.env.SKY_PREVIEW + "/" + mode + "-" + tone + ".png",
          });
        await page.keyboard.press("Escape");
      }
    }
    assert.equal(backgrounds.size, 6);
    assert.equal(selections.size, 6);

    await page.goto(origin + "/#/resources", { waitUntil: "domcontentloaded" });
    const trigger = page.locator(".studio-topbar .lc-trigger");
    await trigger.waitFor();
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 760 });
      await trigger.click();
      const dialog = page.locator(".studio-topbar dialog[open]");
      const glass = await dialog.evaluate((el) => {
        const menu = el.querySelector(".lc-menu");
        return {
          blur: getComputedStyle(el).backdropFilter,
          paper: getComputedStyle(menu).backgroundColor,
          fits: el.scrollWidth <= el.clientWidth && el.clientWidth <= innerWidth,
        };
      });
      assert.match(glass.blur, /blur\(/);
      assert.match(glass.paper, /^rgba\(/);
      assert.ok(glass.fits);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
    }
    console.log("Studio glass and mobile layout OK");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
