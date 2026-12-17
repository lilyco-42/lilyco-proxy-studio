// Run through test_admin_accounts.sh against a disposable local database only.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  const page = await browser.newPage({ locale: "zh-CN" });
  try {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.name));
    page.setDefaultTimeout(7000);
    const widths = async () => {
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 920 });
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
          "overflow " + width,
        );
      }
    };
    await page.goto("http://127.0.0.1:49387/#/admin/accounts");
    await page.getByText("使用当前 Lilyco 账号进入后台").click();
    await page.getByText(/请先登录 Lilyco 账号.*401/).waitFor();
    await page
      .locator("main input[type=password]")
      .fill(process.env.PROXY_STUDIO_ADMIN_TOKEN);
    await page.getByText("验证并解锁管理后台").click();
    await page.getByLabel("搜索账号").fill("demo");
    await page.getByText("搜索", { exact: true }).click();
    await page.getByText("demo", { exact: true }).waitFor();
    await widths();
    await page.getByText("demo", { exact: true }).click();
    await page.getByText("停用主站账号", { exact: true }).waitFor();
    await page.getByText(/暂时无法读取子站权益/).waitFor();
    await widths();
    for (const label of ["停用主站账号", "恢复主站账号"]) {
      await page.getByRole("button", { name: label, exact: true }).click();
      const confirm = page.getByText("确认操作");
      assert.ok(await confirm.isDisabled());
      await page.getByLabel("操作原因").fill("本地功能测试");
      await widths();
      await confirm.click();
      await page
        .getByRole("button", {
          name: label === "停用主站账号" ? "恢复主站账号" : "停用主站账号",
          exact: true,
        })
        .waitFor();
    }
    await page.getByText("管理记录", { exact: true }).click();
    await page.getByText("account.enable", { exact: true }).waitFor();
    await page.getByText("account.disable", { exact: true }).waitFor();
    await page.evaluate(()=>{location.hash="/admin/roles"})
    await page.getByLabel("搜索授权账号").fill("demo")
    await widths()
    await page.getByRole("button",{name:"设为超级管理员"}).click()
    await page.getByLabel("变更原因").fill("本地权限测试")
    await widths()
    await page.getByText("确认授权",{exact:true}).click()
    await page.getByRole("button",{name:"撤销权限"}).click()
    await page.getByLabel("变更原因").fill("测试结束")
    await page.getByText("确认撤销",{exact:true}).click()
    await page.getByRole("button",{name:"设为超级管理员"}).waitFor()
    console.log("Role grant and revoke passed")
    await page.getByRole("button",{name:"灰度测试中心",exact:true}).click()
    await page.getByRole("link",{name:/魔女动效/}).click()
    const clickLab=name=>page.getByRole("button",{name,exact:true}).click()
    const exact=page.frameLocator('iframe[title="魔女精确版舞台"]')
    const moon=exact.locator(".version-2")
    await moon.waitFor()
    assert.equal(await moon.locator(".light > div").count(),12)
    await clickLab("暂停")
    assert(await moon.evaluate(el=>el.getAnimations({subtree:true}).length>15 && el.getAnimations({subtree:true}).every(a=>a.playState==="paused")))
    await widths()
    await clickLab("继续播放")
    await page.waitForTimeout(6200)
    await page.locator(".witch-frame").screenshot({path:"/tmp/exactMoon.png"})
    await moon.evaluate(el=>el.setAttribute("data-first","yes"))
    await exact.locator("[data-first]").waitFor({state:"detached",timeout:9000})
    await moon.waitFor()
    await clickLab("单段循环 · 切换连播")
    await moon.evaluate(el=>el.getAnimations({subtree:true}).forEach(a=>a.playbackRate=6))
    await exact.locator(".version-3").waitFor()
    await clickLab("简化版")
    await clickLab("从头重播")
    await clickLab("暂停")
    await widths()
    await clickLab("继续播放")
    await page.waitForTimeout(1450)
    await page.locator(".witch-frame").screenshot({path:"/tmp/witchTest.png"})
    await page.getByText(/02 .*星环旋转/).waitFor()
    await page.getByText(/03 .*月光折射/).waitFor()
    await page.getByText("月夜来信",{exact:true}).waitFor()
    await clickLab("全屏")
    await clickLab("退出全屏")
    await clickLab("从头重播")
    await clickLab("星夜落幕")
    await clickLab("循环播放")
    await page.getByText(/01 .*魔盒初启/).waitFor()
    await page.getByRole("link",{name:/灰度测试中心/}).click()
    await page.getByRole("link",{name:/积分充值概览/}).click()
    await page.getByRole("button",{name:"切回旧版"}).click()
    console.log("Labs animation, navigation and preview passed")
    assert.deepEqual(errors, []);
    console.log(
      "Directory search, four widths, required reason, disable, restore and audit passed",
    );
  } finally {
    await browser.close();
  }
})();
