// Run against scripts/preview_wechat.py. Only use the local simulator.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:' + (process.env.PREVIEW_PORT || '49382') + '/';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const page = await browser.newPage({ locale: 'zh-CN' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [old, target] of [
      ['#/shop', '#/vpn/plans'],
      ['#/shop?tab=ecosystem', '#/memberships'],
      ['#/shop?sku=example', '#/memberships?sku=example'],
      ['#/shop?tab=wallet', '#/wallet'],
      ['#/shop?pack=pack_200', '#/wallet?pack=pack_200'],
      ['#/shop?out_trade_no=test', '?out_trade_no=test#/wallet'],
      ['?order_no=test#/shop', '?order_no=test#/wallet'],
    ]) {
      await page.goto(base + old);
      await page.waitForURL(url => url.href === base + target);
    }
    for (const path of ['wallet', 'vpn/plans', 'memberships']) {
      await page.goto(base + '#/' + path);
      await page.reload();
      await page.locator('main').waitFor();
      if (path === 'wallet') await page.getByLabel('微信充值档位').waitFor();
      if (path === 'memberships') await page.getByText(/当前可用生态积分/).waitFor();
      if (path !== "wallet") await page.locator(".ly-tier-action button").first().waitFor();
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 920 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.equal(overflow, 0, path + ' overflow at ' + width);
        if (width === 1440 && path !== "wallet") {
          const tops = await page.locator(".ly-tier-action").evaluateAll(nodes => nodes.slice(0,3).map(n => n.offsetTop));
          assert.equal(new Set(tops).size, 1, path + " action alignment " + tops);
        }
      }
      assert.equal(await page.getByLabel('微信充值档位').count(), path === 'wallet' ? 1 : 0);
      console.log(path, 'passed');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})();
