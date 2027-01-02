// Requires playwright-core, Chromium and zbarimg. All requests are intercepted.
// Run: node scripts/test_cursor_checkout.cjs
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
(async () => {
  const { buildToolsHtml } = await import("../web/tools-page.mjs");
  const html = buildToolsHtml({
    origin: "https://studio.test",
    branding: {},
    escape: String,
  });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  try {
    for (const width of [1280, 390]) {
      const p = await browser.newPage({ viewport: { width, height: 850 } });
      p.setDefaultTimeout(4000);
      const errors = [],
        calls = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.log("ERR", e.stack?.slice(0, 260));
      });
      let nextOrder = 0, holdCheck = false, checkError = false;
      const delayed = Promise.withResolvers();
      let jobs = 0,
        paid = false,
        bad = false,
        login = false;
      const code = "weixin://wxpay/bizpayurl?pr=TEST12345";
      await p.addInitScript(() =>
        localStorage.setItem("lilyco42_wallet_session", "mock-session"),
      );
      await p.route("**/*", (route) => {
        const req = route.request(),
          path = new URL(req.url()).pathname;
        const reply = (json, status = 200) => route.fulfill({ status, json });
        if (path.endsWith(".jpg"))
          return route.fulfill({
            contentType: "image/svg+xml",
            headers: { "access-control-allow-origin": "*" },
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="8" cy="8" r="8"/></svg>',
          });
        if (path === "/tools/")
          return route.fulfill({ contentType: "text/html", body: html });
        if (path.endsWith("/hok-heroes"))
          return reply({
            ok: true,
            total_heroes: 2,
            total_skins: 2,
            heroes: ["少司缘", "小乔"].map((name, id) => ({
              id: id + 1,
              name,
              title: "",
              skins: [id ? "天鹅之梦" : "默认"],
            })),
          });
        if (path.endsWith("/cursors/jobs") && req.method() === "POST") {
          jobs++;
          return reply({ ok: false, required: 10, available: 0 }, 402);
        }
        if (path.startsWith("/wallet-api/")) {
          calls.push([
            req.method(),
            req.headers().authorization,
            path,
            req.postDataJSON(),
          ]);
          if (login) return reply({}, 401);
          if (path.endsWith("check") && checkError) return reply({ok:false},502);
          if (path.endsWith("check") && holdCheck) {
            holdCheck = false;
            delayed.resolve(() => reply({
              ok: true, order_no: path.split("/").at(-2), status: "paid",
            }));
            return;
          }
          if (path.endsWith("check"))
            return reply({
              ok: true,
              order_no: path.split("/").at(-2),
              status: paid ? "paid" : "pending",
            });
          return reply({
            ok: true,
            order_no: "test-" + ++nextOrder,
            ...(path.includes("/alipay/") ? { amount_cny: 1 } : { amount_fen: bad ? 500 : 100 }),
            points_credit: 10,
            code_url: code,
            payment_url: "https://openapi.alipay.com/test",
          });
        }
        if (path.startsWith("/api/"))
          return reply({
            ok: true,
            themes: [],
            jobs: [],
            standard_gen_cost: 10,
            vip_gen_cost: 5,
          });
        return route.abort();
      });
      await p.goto("https://studio.test/tools/?tool=cursor");
      const click = (s) => p.locator(s).click();
      await click('[data-ugc-series="王者荣耀"]');
      await p.fill("#curUgcSearch", "天鹅之梦");
      await p.press("#curUgcSearch", "Enter");
      await click("#curHokOfferBtn");
      await p.waitForFunction(() =>
        document
          .querySelector("#curHokSkinsTitle")
          .textContent.includes("小乔"),
      );
      await click("#curHokSkinsGrid button");
      await p.waitForFunction(() =>
        document.querySelector("#curAiPrompt").value.includes("天鹅之梦"),
      );
      const original = await p.inputValue("#curAiPrompt");
      await click("#curAiGenBtn");
      await p.waitForSelector("#curPayModal.open");
      assert.equal(await p.getAttribute(".pay-tier.active", "data-pts"), "10");
      login = true;
      await click("#curPayWechatBtn");
      await p.waitForSelector("#curPayLoginRow");
      login = false;
      bad = true;
      await click("#curPayWechatBtn");
      await p.waitForFunction(() =>
        document.querySelector("#curPayMsg").textContent.includes("不匹配"),
      );
      assert(!(await p.isVisible("#curPayQrWrap")));
      bad = false;
      await click("#curPayWechatBtn");
      await p.waitForSelector("#curPayQrWrap");
      const png = Buffer.from(
        (await p.$eval("#curPayQrCanvas", (el) => el.toDataURL())).split(
          ",",
        )[1],
        "base64",
      );
      assert.equal(
        execFileSync("zbarimg", ["--quiet", "--raw", "-"], { input: png })
          .toString()
          .trim(),
        code,
      );
      await click("#curPayManualCheckBtn");
      await p.waitForFunction(() =>
        document.querySelector("#curPayMsg").textContent.includes("勿重复"),
      );
      // Reject a change when the old order cannot be verified. A pending change needs consent.
      checkError = true;
      await click('[data-fen="500"]');
      await p.waitForFunction(()=>document.querySelector("#curPayMsg").textContent.includes("暂未核验"));
      assert(await p.isVisible("#curPayQrWrap"));
      assert.equal(await p.getAttribute(".pay-tier.active", "data-fen"),"100");
      checkError = false;
      const dialog = p.waitForEvent("dialog");
      const switchAttempt = click("#curPayChange");
      await (await dialog).dismiss();
      await switchAttempt;
      assert(await p.isVisible("#curPayQrWrap"));
      assert.equal(nextOrder,2);
      p.once("dialog", d=>d.accept());
      await click('[data-fen="500"]');
      await p.waitForSelector("#curPayQrWrap",{state:"hidden"});
      await click('[data-fen="100"]');
      await click("#curPayWechatBtn");
      await p.waitForSelector("#curPayQrWrap");
      // A late "paid" response for a replaced order must not settle the new one.
      holdCheck = true;
      await p.evaluate(() => {
        window.oldCheck = document.querySelector("#curPayManualCheckBtn").onclick();
      });
      const releaseOldCheck = await Promise.race([
        delayed.promise,
        p.waitForTimeout(3500).then(() => { throw new Error("old check not intercepted"); }),
      ]);
      assert(await p.isDisabled('[data-fen="500"]'));
      assert(await p.isDisabled('#curPayChange'));
      await click("#curPayCloseBtn");
      await click("#curAiGenBtn");
      await p.waitForSelector("#curPayModal.open");
      assert(!(await p.isVisible("#curPayQrWrap")));
      if (width === 390) await p.evaluate(() => (window.open = () => null));
      await click(width === 390 ? "#curPayAlipayBtn" : "#curPayWechatBtn");
      await p.waitForSelector("#curPayQrWrap");
      if (width === 390) assert(await p.isVisible("#curPayAlipayLink"));
      await releaseOldCheck();
      await p.evaluate(() => window.oldCheck);
      assert(await p.isVisible("#curPayQrWrap"));
      assert(!(await p.textContent("#curPayMsg")).includes("积分已到账"));
      assert.equal(jobs, 2);
      paid = true;
      // The original order settles while switching. Do not show another checkout.
      if (width === 390) await click('[data-fen="500"]');
      await p.waitForFunction(
        () =>
          document
            .querySelector("#curPayMsg")
            .textContent.includes("积分已到账"),
        null,
        { timeout: 5500 },
      );
      assert(
        calls.every(([m, h]) => m === "POST" && h === "Bearer mock-session"),
      );
      assert.equal(
        calls.at(-1)[2],
        "/wallet-api/api/payments/" +
          (width === 390 ? "alipay" : "wechat") +
          "/orders/test-" + nextOrder + "/check",
      );
      assert.equal(nextOrder,4);
      assert(await p.isDisabled("#curPayWechatBtn"));
      assert(await p.isDisabled('[data-fen="500"]'));
      assert.equal(calls.at(-2)[3].amount_fen, 100);
      assert.equal(jobs, 2);
      await click("#curPayCloseBtn");
      assert.equal(await p.inputValue("#curAiPrompt"), original);
      assert.match(calls.at(-2)[3].reference, /^cur_(ap|wx)_hok_/);
      assert.deepEqual(errors, []);
      console.log("PASS", width, calls.length);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
