// Synthetic orders only. Run against the disposable admin fixture.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  try {
    const p = await browser.newPage({
      locale: "zh-CN",
      viewport: { width: 1360, height: 950 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(8000);
    const user = {
      id: 351,
      username: "user_0123456789ab4def89abcdef01234567",
      email: "jun@example.org",
      enabled: true,
      plan_name: "Plus",
      created_at: Math.floor(Date.now() / 1000),
      expire_at: 0,
      total_bytes: 300 * 1073741824,
      download_bytes: 0,
      upload_bytes: 0,
    };
    const order = {
      id: 81,
      user_id: 351,
      order_no: "PLAN1",
      plan_name: "Plus",
      status: "paid",
      traffic_gb: 300,
      duration_days: 30,
      created_at: user.created_at,
      amount_cny: 100,
    };
    const row = {
      ...user,
      created: user.created_at,
      plan: "Plus",
      login: "Jun",
      credential: 11,
    };
    const entry = {
      time: user.created_at,
      status: "paid",
      kind: "Plus",
      reference: "PLAN1",
      amount: 100,
    };
    const fixtures = {
      users: [user],
      orders: [order],
      accounts: { total: 1, items: [row] },
      "accounts/351": {
        ...row,
        sessions: 1,
        failures: 0,
        total: user.total_bytes,
        used: 4000,
        wallet: { paid: 530, bonus: 0 },
        orders: [entry, { ...entry, status: "cancelled", kind: "Cancel" }],
        payments: [
          { ...entry, kind: "alipay", amount: 12, reference: "PAY1" },
          { ...entry, status: "pending", amount: 89, reference: "PENDING" },
        ],
        points: [
          { ...entry, reference: "wallet:PLAN1", amount: -1000 },
          { ...entry, reference: "alipay:topup:PAY1", amount: 120 },
        ],
        redemptions: [
          {
            ...entry,
            reference: "VIP1",
            kind: "moji_pro",
            status: "30 天",
            amount: 80,
          },
        ],
      },
      "accounts/351/apps": {
        linked: true,
        username: "Jun",
        tier: "pro",
        until: Date.now() + 86400000,
        music: { linked: true, plan: "VIP", active: true },
        cutout: { tier: "pro", active: false, expiresAt: 1 },
      },
      "gift-cards": [
        {
          id: 10,
          code: "NEVER-SHOW-THIS",
          redeemed_by: 351,
          redeemed_at: user.created_at,
          plan_name: "Go",
          duration_days: 7,
          traffic_gb: 2,
        },
      ],
    };
    let snapshots = 0,
      individual = 0;
    fixtures["accounts/memberships"] = {
      refreshing: 0,
      rows: {
        351: {
          ...fixtures["accounts/351"],
          apps: fixtures["accounts/351/apps"],
        },
      },
    };
    for (let id = 1; id <= 268; id++) {
      fixtures.users.push({
        ...user,
        id,
        username: "sample" + id,
        email: "sample" + id + "@example.org",
        plan_name: "",
        total_bytes: 0,
      });
      fixtures["accounts/memberships"].rows[id] = {
        apps: { linked: false },
        orders: [],
        payments: [],
        redemptions: [],
      };
    }
    await p.route("**/api/v1/admin/**", (r) => {
      const key = new URL(r.request().url()).pathname.split("/admin/")[1];
      if (key === "accounts/ledger") {
        const args = new URL(r.request().url()).searchParams;
        const tab = args.get("tab"),
          older = args.get("before") !== "0";
        const payment = tab === "payments",
          audit = tab === "audit";
        if (payment && args.get("q") === "afdian")
          return r.fulfill({
            json: {
              ok: true,
              data: {
                more: false,
                items: [1, 30].map((amount) => ({
                  id: amount,
                  user: 351,
                  time: user.created_at,
                  kind: "afdian",
                  amount,
                  delta: amount * 10,
                  status: "paid",
                })),
              },
            },
          });
        const item = {
          id: older ? 1 : 2,
          user: 351,
          time: user.created_at,
          reference: "check-wallet-history",
          kind: audit ? "payment.wechat" : payment ? "wechat" : "测试入账",
          amount: payment ? 20 : null,
          delta: audit ? null : 200,
          status: payment ? "paid" : "in",
          balance: payment || audit ? null : older ? 100 : 300,
        };
        return r.fulfill({
          json: {
            ok: true,
            data: {
              more: !older && tab === "points",
              items:
                args.get("user") === "999"
                  ? []
                  : payment && !args.get("status")
                    ? [
                        item,
                        {
                          ...item,
                          id: 7,
                          status: "pending",
                          amount: 99,
                          delta: 990,
                        },
                      ]
                    : [item],
            },
          },
        });
      }
      if (key === "accounts/memberships") snapshots++;
      if (/^accounts\/\d/.test(key)) individual++;
      return Object.hasOwn(fixtures, key)
        ? r.fulfill({ json: { ok: true, data: fixtures[key] } })
        : r.continue();
    });
    await p.goto("http://127.0.0.1:49387/#/admin/accounts");
    await p
      .locator("main input[type=password]")
      .fill(process.env.PROXY_STUDIO_ADMIN_TOKEN);
    await p.getByText("验证并解锁管理后台").click();
    await p.getByText("Jun", { exact: true }).waitFor();
    const widths = async (name) => {
      for (const width of [320, 390, 768, 1440]) {
        await p.setViewportSize({ width, height: 1000 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + width,
        );
        if (process.env.ADMIN_PREVIEW && [390, 1440].includes(width))
          await p.screenshot({
            path: process.env.ADMIN_PREVIEW + "/" + name + width + ".png",
            fullPage: true,
          });
      }
    };
    await p.getByText("墨页 PRO · 有效", { exact: true }).waitFor();
    await p.getByText("音乐 VIP · 有效", { exact: true }).waitFor();
    await widths("directory");
    assert.equal(await p.getByLabel("流水关键词").count(), 0);
    const choose = (label, value) =>
      p.getByRole("combobox", { name: label, exact: true }).selectOption(value);
    await choose("应用", "moji");
    await choose("套餐", "PRO");
    await choose("会员状态", "active");
    await choose("钱包充值", "alipay");
    await p.getByText("支付宝充值", { exact: true }).waitFor();
    await choose("钱包充值", "wechat");
    await p.getByText("没有找到账号").waitFor();
    await choose("钱包充值", "paid");
    await choose("会员状态", "verified");
    await p.getByText("已购/兑换 · 墨页 PRO", { exact: true }).waitFor();
    await choose("应用", "vpn");
    await p.getByText("没有找到账号").waitFor();
    await choose("应用", "moji");
    await choose("会员状态", "bought");
    await p.getByText("已购/兑换 · 墨页 PRO", { exact: true }).waitFor();
    await choose("应用", "cutout");
    await p.getByText("没有找到账号").waitFor();
    await choose("会员状态", "active");
    await p.getByText("没有找到账号").waitFor();
    await choose("会员状态", "inactive");
    await p.getByText("抠图 PRO · 未生效", { exact: true }).waitFor();
    await choose("应用", "music");
    await choose("会员状态", "active");
    await choose("套餐", "VIP");
    await p.getByText("音乐 VIP · 有效", { exact: true }).waitFor();
    await widths("filtered");
    if (individual || snapshots !== 1)
      throw Error(JSON.stringify({ individual, snapshots }));
    await p.getByText("清除会员筛选").click();
    await p.getByRole("button", { name: /系统编号\s*1/ }).click();
    await p.getByText(user.email, { exact: true }).waitFor();
    await p.getByRole("button", { name: /近期套餐买家/ }).click();
    await p.getByText("已购 · Plus").click();
    await p.getByText("购买与兑换").waitFor();
    const purchases = await p
      .getByText("购买与兑换")
      .locator("xpath=ancestor::section[1]")
      .innerText();
    for (const s of [
      "1000 积分",
      "120 积分",
      "墨页 Pro",
      "¥12.00",
      "礼品卡 · Go",
      "300 GB",
    ])
      assert(purchases.includes(s), s);
    for (const s of ["NEVER-SHOW-THIS", "PENDING", "Cancel", "¥89.00"])
      assert(!purchases.includes(s), s);
    await widths("detail");
    await p.getByText("返回账号列表").click();
    await p.getByText(user.email, { exact: true }).waitFor();
    await p.evaluate(() => {
      location.hash = "/admin/commerce";
    });
    await p.getByText("VPN 套餐订单 (1)", { exact: true }).waitFor();
    await p.getByText("钱包流水", { exact: true }).click();
    await p.getByRole("heading", { name: /钱包流水.*#351/ }).waitFor();
    await p.getByText("支付宝", { exact: true }).waitFor();
    await p.getByText("待支付", { exact: true }).waitFor();
    await widths("wallet");
    assert.deepEqual(errors, []);
    await p.evaluate(() => {
      location.hash = "/admin/commerce";
    });
    await p.getByRole("link", { name: /爱发电充值/ }).click();
    await p.getByText("¥1.00 · 已支付", { exact: true }).waitFor();
    await p.getByText("¥30.00 · 已支付", { exact: true }).waitFor();
    const walletTab = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.evaluate(() => {
      location.hash = "/admin/points";
    });
    await p.getByText("余额 300", { exact: true }).waitFor();
    await widths("history");
    await walletTab("下一页");
    await p.getByText("余额 100", { exact: true }).waitFor();
    await p.getByLabel("用户编号", { exact: true }).fill("999");
    await walletTab("查询流水");
    await p.getByText("没有符合条件的记录").waitFor();
    await walletTab("重置");
    await p.getByRole("link", { name: "积分充值", exact: true }).click();
    await p.getByText("¥20.00 · 已支付", { exact: true }).waitFor();
    assert(
      !(await p.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some((e) => e.name.includes("PaymentPreview-")),
      )),
    );
    await walletTab("试用新版概览");
    await p.getByText("本页实收", { exact: true }).waitFor();
    const paidStats = p.getByRole("region", { name: "充值概览" });
    assert((await paidStats.innerText()).includes("¥20.00"));
    assert(!(await paidStats.innerText()).includes("¥119.00"));
    await paidStats.getByText("200", { exact: true }).waitFor();
    await walletTab("爱发电");
    await p.getByText("¥1.00 · 已支付", { exact: true }).waitFor();
    await p.getByText("¥30.00 · 已支付", { exact: true }).waitFor();
    const summary = p.getByRole("region", { name: "充值概览" });
    await summary.getByText("¥31.00", { exact: true }).first().waitFor();
    await summary.getByText("310", { exact: true }).waitFor();
    await widths("preview");
    await walletTab("收起明细");
    await walletTab("只看已支付");
    await walletTab("查看全部状态");
    await walletTab("切回旧版");
    assert.equal(await summary.count(), 0);
    await p.getByRole("link", { name: "钱包审计", exact: true }).click();
    await p.getByText("微信充值", { exact: true }).waitFor();
    assert.equal(await p.getByLabel("搜索账号", { exact: true }).count(), 0);
    await p.evaluate(() => {
      location.hash = "/admin/accounts?channel=afdian";
    });
    await p.getByText("¥1.00 · 已支付", { exact: true }).waitFor();
    assert(p.url().endsWith("/admin/payments?channel=afdian"));
    assert.deepEqual(errors, []);
    console.log(
      "Purchased items, wallet credits, exclusions, filters and four widths passed",
    );
  } finally {
    await browser.close();
  }
})();
