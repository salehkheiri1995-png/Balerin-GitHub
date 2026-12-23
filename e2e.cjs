const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch(
    process.platform === "win32" ? { channel: "chrome" } : {},
  );
  try {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 940 },
    });
    page.setDefaultTimeout(15000);
    page.on("dialog", async (d) => {
      console.log(d.message());
      await d.dismiss();
    });
    page.on("pageerror", (e) => console.log(e.message.slice(0, 200)));
    await page.goto("http://localhost:3100", { waitUntil: "networkidle" });
    await page.screenshot({ path: "desktop.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "mobile.png" });
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= 390),
    );
    const click = (text) =>
      page.getByText(text, { exact: true }).first().click();
    await page.locator("article a").first().click();
    await page.waitForLoadState("networkidle");
    await page.locator("button[data-size]:not([disabled])").first().click();
    await click("افزودن به سبد خرید");
    await click("ادامه خرید");
    await page.waitForLoadState("networkidle");
    await page
      .locator("input[type=tel],input[dir=ltr]")
      .first()
      .fill("0912" + String(Math.random()).slice(2, 9));
    await click("دریافت کد");
    await page.locator("[name=code]").waitFor();
    await page
      .locator("[name=code]")
      .fill(
        (await page.locator(".authEntry p").first().innerText()).match(/\d{6}/)[0],
      );
    await click("تأیید و ورود");
    await page.waitForSelector("form.addrForm");
    await page.waitForLoadState("networkidle");
    await page.locator("form.addrForm [name=recipient]").fill("سارا آزمایشی");
    await page.locator("form.addrForm [name=province]").selectOption("تهران");
    await page.locator("form.addrForm [name=city]").selectOption("تهران");
    await page.locator("form.addrForm [name=postal]").fill("1234567890");
    await page.locator("form.addrForm [name=plaque]").fill("۱۲");
    await page.locator("form.addrForm [name=unit]").fill("۳");
    await page
      .locator("form.addrForm [name=street]")
      .fill("نشانی آزمایشی تهران، خیابان ولیعصر، کوچه تست");
    await page.getByRole("button", { name: "ثبت آدرس جدید" }).click();
    await page.waitForSelector(".addrCard");
    await page.waitForLoadState("networkidle");
    await click("ثبت سفارش و پرداخت");
    await page.waitForURL("**/pay/*");
    await page.waitForLoadState("networkidle");
    await click("تأیید پرداخت آزمایشی");
    await page.getByText("پرداخت سفارش ثبت شد.").waitFor();
    console.log("checkout passed");
  } finally {
    await browser.close();
  }
})();

