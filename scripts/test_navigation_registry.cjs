const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 860 } });
    await p.addInitScript(() => {
      localStorage.setItem("lilyco42_wallet_session", "mock_session_123");
      localStorage.setItem("lilyco42_wallet_login", "demo");
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const path = new URL(r.request().url()).pathname;
      if (path === "/api/v1/account/session")
        return r.fulfill({ json: { id: "mock" } });
      if (path.startsWith("/api/v1/me/")) {
        const line = {
          id: 0,
          main: true,
          plan: "Go",
          enabled: true,
          used: 1,
          total: 100,
          expires: Math.floor(Date.now() / 1000) + 86400,
          path: "/api/v1/client/subscribe?token=mock",
        };
        return r.fulfill({
          json: {
            ok: true,
            data: {
              user: {
                username: "demo",
                plan_name: "Go",
                sub_token: "mock_session_123",
                enabled: true,
                expire_at: line.expires,
              },
              subscriptions: [line],
              sub_path: line.path,
              referral: {
                invite_code: "",
                invited_count: 0,
                total_commission_cny: 0,
              },
              orders: [],
              tickets: [],
            },
          },
        });
      }
      if (path.startsWith("/api/") || path.startsWith("/wallet-api/"))
        return r.fulfill({
          json: {
            ok: true,
            mode: "live",
            alipay: true,
            wechat: true,
            afdian: true,
            paid_points: 24239,
            ledger: [],
            data: {
              user: { username: "demo", enabled: true },
              subscriptions: [],
              paid_balance: 24239,
              bonus_balance: 0,
            },
            topup_tiers_cny: [1],
            products: [{ product: "test", price_cny: 1, points_credit: 10 }],
            configured: true,
            points_per_cny: 10,
            topup_tiers_fen: [100],
          },
        });
      if (path === "/" || path.startsWith("/assets/"))
        return process.env.PORTAL_LIVE === "1"
          ? r.continue()
          : r.fulfill({
              path:
                require("node:path").join(__dirname, "../web/dist-edge") +
                (path === "/" ? "/index.html" : path),
            });
      return r.abort();
    });
    await p.goto("https://lilyco42.top/#/wallet", {
      waitUntil: "domcontentloaded",
    });
    await p
      .getByText("跳转收银台")
      .waitFor({ timeout: 8000 })
      .catch(async (e) => {
        console.log((await p.locator("body").innerText()).slice(0, 240));
        throw e;
      });
    const assert = require("node:assert/strict");
    p.setDefaultTimeout(5000);
    const open = async () => {
      await p.keyboard.press("Control+k");
      await p.locator("[cmdk-input]").waitFor();
    };
    const item = (name) =>
      p.locator("[cmdk-item]:visible").filter({ hasText: name });
    await open();
    const names = [
      "账号中心",
      "钱包充值",
      "应用会员",
      "我的订阅",
      "VPN 套餐",
      "节点状态",
      "使用引导",
      "刷新钱包余额",
    ];
    for (const name of names) assert.equal(await item(name).count(), 1, name);
    assert.equal(await item("统一账号管理").count(), 0);
    for (const [word, label] of [
      ["qbcz", "钱包充值"],
      ["qianbao", "钱包充值"],
      ["客户端指南", "使用引导"],
      ["Lilyco 钱包", "钱包充值"],
      ["激活", "应用会员"],
      ["账号中心", "账号中心"],
    ]) {
      await p.locator("[cmdk-input]").fill(word);
      await item(label).waitFor();
    }
    await item("账号中心").click();
    await p.waitForURL("**/#/resources");
    await p.locator("#new-password").waitFor();
    await open();
    assert.equal(await item("刷新钱包余额").count(), 0);
    await item("修改密码").click();
    await p.waitForFunction(
      () => document.activeElement?.id === "new-password",
    );
    await p.locator("#new-password").blur();
    await open();
    await item("我的订阅").click();
    await p.waitForURL("**/#/home");
    await open();
    await item("复制主订阅链接").waitFor();
    assert.equal(await item("修改密码").count(), 1);
    await item("钱包充值").click();
    await p.waitForURL("**/#/wallet");
    await open();
    await item("刷新钱包余额").waitFor();
    assert.equal(await item("修改密码").count(), 0);
    assert.equal(await item("复制主订阅链接").count(), 0);
    assert.deepEqual(errors, []);
    console.log("PASS", names);
  } finally {
    await b.close();
  }
})();
