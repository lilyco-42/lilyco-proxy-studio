// Offline browser checks. Run from repo root with playwright-core and Chromium.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const { execFileSync } = require("node:child_process");

async function test(browser, html, width) {
  const p = await browser.newPage({ viewport: { width, height: 850 } });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const pixel = await p.evaluate(() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 48;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#e45032";
    ctx.fillRect(4, 4, 30, 30);
    return cv.toDataURL();
  });
  const png = Buffer.from(pixel.split(",")[1], "base64");
  const image = {
    contentType: "image/png",
    headers: { "access-control-allow-origin": "*" },
    body: png,
  };
  const downloads = [];
  const events = [];
  const wallet = {status: "pending"};
  const channel = width === 390 ? "alipay" : "wechat";
  let anonymous = true;
  const themes = [0, 20].map((price, i) => ({
    id: "theme-" + i,
    title: "王者荣耀 小乔·" + (i ? "定制款" : "经典"),
    tags: ["王者荣耀", "小乔"],
    author_name: "fixture",
    downloads_count: 1,
    price_points: price,
    preview_arrow_b64: pixel,
    already_owned: false,
  }));
  const slots = Object.fromEntries(
    ["Arrow", "Hand", "IBeam", "Wait", "AppStarting"].map((role) => [
      role,
      { frames_b64: [pixel], hotX: 1, hotY: 1, delayMs: 320 },
    ]),
  );
  await p.route("**/*", (route) => {
    const path = new URL(route.request().url()).pathname;
    const reply = (json, status = 200) => route.fulfill({ json, status });
    if (path === "/tools/")
      return route.fulfill({ contentType: "text/html", body: html });
    if (path.endsWith("/hok-heroes"))
      return reply({
        ok: true,
        total_heroes: 2,
        total_skins: 3,
        heroes: [
          { id: 1, name: "少司缘", title: "", skins: ["经典"] },
          { id: 2, name: "小乔", title: "", skins: ["经典", "天鹅之梦"] },
        ],
      });
    if (path.endsWith(".jpg") || path.endsWith(".png"))
      return route.fulfill(image);
    if (path.endsWith("/market")) return reply({ ok: true, themes });
    if (path.endsWith("/download")) {
      downloads.push(path);
      if (path.includes("theme-1")) {
        events.push({stage:"unlock"});
        if (wallet.status === "paid") return reply({ok:true, price_paid:20, slots});
      }
      if (anonymous) return reply({ ok: false }, 401);
      return path.includes("theme-0")
        ? reply({ ok: true, price_paid: 0, slots })
        : reply({ ok: false, required: 20, available: 0 }, 402);
    }
    if (path === "/wallet-api/api/payments/" + channel + "/intents") {
      const body = route.request().postDataJSON();
      Object.assign(wallet, {reference:body.reference, amount_fen:body.amount_fen, channel});
      events.push({stage:"intent", ref:body.reference});
      return reply({ok:true,order_no:"mock-paid",points_credit:50,
        ...(channel === "wechat" ? {amount_fen:500,code_url:"weixin://wxpay/bizpayurl?pr=TEST"}
          : {amount_cny:5,payment_url:"https://openapi.alipay.com/test"})});
    }
    if (path === "/wallet-api/api/payments/" + channel + "/orders/mock-paid/check") {
      wallet.status = "paid";
      return reply({ok:true, order_no:"mock-paid", status:"paid"});
    }
    if (route.request().method() === "POST")
      errors.push("Unplanned POST " + path);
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
  const click = (selector) => p.locator(selector).click();
  await click('[data-ugc-series="王者荣耀"]');
  events.push({stage:"store"});
  const initial = await p.textContent("#curOsActiveName");
  await click(".cur-ugc-item:first-child .cur-ugc-prev");
  await p.waitForFunction(() =>
    document.querySelector("#curTryPad").style.cursor.startsWith("url("),
  );
  assert.equal(downloads.length, 0);
  assert(await p.$eval("#curTryDialog", (d) => d.scrollWidth <= d.clientWidth));
  if (process.env.CURSOR_SHOTS)
    await p
      .locator("#curTryDialog")
      .screenshot({
        path: process.env.CURSOR_SHOTS + "/preview-" + width + ".png",
      });
  await p.keyboard.press("Escape");
  assert.equal(await p.textContent("#curOsActiveName"), initial);
  await click(".cur-ugc-item:last-child .cur-ugc-dl");
  assert.equal(downloads.length, 0);
  events.push({stage:"preview"});
  assert.match(await p.textContent("#curTryCost"), /20 积分/);
  await click("#curTryWin");
  await p.waitForSelector("#curTryLogin");
  assert(!(await p.isVisible("#curPayModal")));
  anonymous = false;
  await click("#curTryWin");
  await p.waitForSelector("#curPayModal.open");
  events.push({stage:"topup"});
  assert.equal(await p.getAttribute(".pay-tier.active", "data-pts"), "50");
  assert.match(await p.textContent("#curPayEstimate"), /剩余 30 积分/);
  await click('[data-fen="100"]');
  assert.match(await p.textContent("#curPayEstimate"), /仍差 10 积分/);
  await click('[data-fen="500"]');
  if(channel === "alipay") await p.evaluate(()=>window.open=()=>null);
  await click(channel === "wechat" ? "#curPayWechatBtn" : "#curPayAlipayBtn");
  await p.waitForSelector("#curPayQrWrap");
  await click("#curPayManualCheckBtn");
  await p.waitForFunction(()=>document.querySelector("#curPayMsg").textContent.includes("积分已到账"));
  assert.equal(wallet.amount_fen,500);
  execFileSync("python3",["-B",require("node:path").join(__dirname,"test_cursor_funnel.py"),"--browser-fixture"],{
    input:JSON.stringify({...wallet,events}),
  });
  await click("#curPayCloseBtn");
  assert(await p.isVisible("#curTryDialog"));
  assert.match(await p.textContent("#curTryTitle"), /定制款/);
  // A top-up alone cannot spend points. Only another explicit click may unlock the theme.
  assert.equal(downloads.length, 2);
  const paidFile = p.waitForEvent("download");
  await click("#curTryWin");
  assert.match((await paidFile).suggestedFilename(),/^LilycoHoK_theme-1_/);
  assert.equal(downloads.length, 3);
  if (await p.isVisible("#curInstallGuideModal"))await click("#curGuideDoneBtn");
  await click(".cur-ugc-item:first-child .cur-ugc-prev");
  const downloadEvent = p.waitForEvent("download");
  await click(width === 390 ? "#curTryLinux" : "#curTryWin");
  const file = await downloadEvent;
  assert.match(file.suggestedFilename(), /^LilycoHoK_theme-0_/);
  const saved = await file.path();
  const bytes = await readFile(saved);
  assert.equal(bytes.readUInt16BE(0), width === 390 ? 0x1f8b : 0x504b);
  if (width === 390)
    assert.match(execFileSync("tar", ["tzf", saved]).toString(), /cursors\//);
  else
    assert.match(
      execFileSync("unzip", ["-Z1", saved]).toString(),
      /install\.inf/i,
    );
  assert.equal(downloads.length, 4);
  if (await p.isVisible("#curInstallGuideModal"))
    await click("#curGuideDoneBtn");
  await click(".cur-ugc-item:first-child .cur-ugc-prev");
  await click("#curTryMore");
  assert.equal(await p.inputValue("#curHokSearch"), "小乔");
  // Force out-of-order completion without relying on network timing.
  await p.evaluate(() => {
    const Native = window.Image;
    window.Image = class extends Native {
      set src(value) {
        if (value.includes("bigskin-1"))
          window.releaseFirst = () => new Promise(resolve => {
            this.addEventListener("load", resolve, { once: true });
            super.src = value;
          });
        else super.src = value;
      }
    };
  });
  await click("#curHokSkinsGrid button:first-child");
  assert(await p.isDisabled("#curAiGenBtn"));
  await click("#curHokSkinsGrid button:last-child");
  await p.waitForFunction(() =>
    document.querySelector("#curAiPrompt").value.includes("天鹅之梦"),
  );
  await p.evaluate(async () => {
    await window.releaseFirst();
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  assert.match(await p.inputValue("#curPubTitle"), /天鹅之梦/);
  assert(await p.isEnabled("#curAiGenBtn"));
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    width,
    file.suggestedFilename(),
    "preview, pricing, paid funnel fixture, explicit unlock, download, reference race",
  );
  await p.close();
}
(async () => {
  const { buildToolsHtml } = await import("../web/tools-page.mjs");
  const html = buildToolsHtml({
    origin: "https://studio.test",
    branding: "",
    escape: String,
  });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  try {
    for (const width of [1280, 390]) await test(browser, html, width);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
