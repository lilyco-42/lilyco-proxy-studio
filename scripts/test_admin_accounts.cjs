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
    assert.deepEqual(errors, []);
    console.log(
      "Directory search, four widths, required reason, disable, restore and audit passed",
    );
  } finally {
    await browser.close();
  }
})();
