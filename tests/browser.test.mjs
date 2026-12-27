import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm } from "node:fs/promises";
import { brotliDecompressSync } from "node:zlib";
import path from "node:path";
import net from "node:net";
import { chromium as playwright } from "playwright-core";
import chromium from "@sparticuz/chromium";
import sharp from "sharp";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}
test(
  "responsive browser booking and admin navigation",
  { timeout: 180000, skip: process.platform !== "linux" },
  async () => {
    const port = await freePort(),
      base = `http://127.0.0.1:${port}`,
      root = path.join(process.cwd(), ".data", `browser-${randomUUID()}`);
    await mkdir(root, { recursive: true });
    const runtime = path.join(root, "runtime");
    await mkdir(runtime, { recursive: true });
    const archive = brotliDecompressSync(
      await readFile("node_modules/@sparticuz/chromium/bin/al2023.tar.br"),
    );
    execFileSync("tar", ["-xf", "-", "-C", runtime], { input: archive });
    const child = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          NODE_ENV: "development",
          DATABASE_URL: "",
          NEXT_DIST_DIR: path.relative(process.cwd(), path.join(root, "next")),
          PGLITE_DIR: path.join(root, "db"),
          UPLOADS_DIR: path.join(root, "uploads"),
          ADMIN_EMAIL: "demo-ui@example.test",
          ADMIN_PASSWORD: "Browser-test-password-123!",
          DEMO_MODE: "true",
          NEXT_TELEMETRY_DISABLED: "1",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let logs = "";
    child.stdout.on("data", (d) => (logs += d));
    child.stderr.on("data", (d) => (logs += d));
    let browser;
    try {
      let ready = false;
      for (let i = 0; i < 160; i++) {
        if (child.exitCode !== null) throw new Error(logs);
        try {
          if ((await fetch(base + "/")).ok) {
            ready = true;
            break;
          }
        } catch {}
        await wait(250);
      }
      assert.ok(ready, logs);
      browser = await playwright.launch({
        executablePath: await chromium.executablePath(),
        args: chromium.args.filter((a) => a !== "--disable-web-security"),
        headless: true,
        env: { ...process.env, LD_LIBRARY_PATH: path.join(runtime, "lib") },
      });
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      page.setDefaultTimeout(10000);
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.goto(base + "/?lang=en", { waitUntil: "networkidle" });
      await page.locator(".hero-copy").waitFor({ state: "visible" });
      assert.match(await page.locator("h1").innerText(), /A new look/);
      assert.equal(
        await page.locator(".public-site").getAttribute("dir"),
        "ltr",
      );
      await page.goto(base + "/", { waitUntil: "networkidle" });
      await page.locator(".hero-copy").waitFor({ state: "visible" });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        390,
      );
      assert.match(await page.locator("h1").innerText(), /استعد ثقتك/);
      await page.getByRole("button", { name: "فتح القائمة" }).click();
      assert.equal(
        await page
          .locator(".site-nav")
          .evaluate((e) => getComputedStyle(e).display),
        "flex",
      );
      await page.locator(".mobile-nav-cta").click();
      const form = page.locator(".booking-form");
      await form
        .locator('input[autocomplete="name"]')
        .fill("مراجع تجربة الواجهة");
      await form.locator('input[autocomplete="tel"]').fill("+9647700000002");
      await form
        .locator('input[autocomplete="address-level2"]')
        .fill("مدينة اختبار");
      await form.locator('input[autocomplete="country-name"]').fill("العراق");
      const future = new Date();
      future.setUTCDate(future.getUTCDate() + 8);
      const date = future.toISOString().slice(0, 10);
      await form.locator('input[type="date"]').fill(date);
      await form.locator("select").nth(2).selectOption("10:00");
      await form.locator('input[type="checkbox"]').check();
      await form.getByRole("button", { name: "إرسال طلب الاستشارة" }).click();
      await page.locator(".booking-success").waitFor({ state: "visible" });
      assert.match(
        await page.locator(".booking-success").innerText(),
        /ليس موعدًا مؤكدًا بعد/,
      );
      assert.match(
        await page.locator(".reference-box strong").innerText(),
        /^NE-/,
      );
      await page.goto(base + "/admin", { waitUntil: "networkidle" });
      await page
        .getByRole("button", { name: "الدخول إلى لوحة المعاينة التجريبية" })
        .click();
      await page
        .locator(".admin-page-heading h1")
        .waitFor({ state: "visible" });
      assert.match(
        await page.locator(".admin-page-heading h1").innerText(),
        /نظرة عامة/,
      );
      await page.getByRole("button", { name: "فتح القائمة" }).click();
      await page
        .locator(".admin-nav")
        .getByRole("button", { name: "طلبات المراجعين" })
        .click();
      await page.getByRole("button", { name: /مراجع تجربة الواجهة/ }).click();
      await page
        .locator(".admin-modal")
        .getByLabel("مرحلة الطلب")
        .selectOption("contacted");
      await page.getByRole("button", { name: "حفظ التغييرات" }).click();
      await page.locator(".admin-modal").waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "فتح القائمة" }).click();
      await page
        .locator(".admin-nav")
        .getByRole("button", { name: "المواعيد", exact: true })
        .click();
      await page.getByRole("button", { name: "إضافة موعد" }).click();
      const modal = page.locator(".admin-modal");
      await modal
        .locator("select")
        .nth(0)
        .selectOption({ label: "مراجع تجربة الواجهة" });
      await modal.locator("select").nth(1).selectOption({ index: 1 });
      await modal.locator("input[type=date]").fill(date);
      await modal.locator("input[type=time]").fill("10:00");
      await modal.getByRole("button", { name: "حفظ الموعد" }).click();
      await modal.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "فتح القائمة" }).click();
      await page
        .locator(".admin-nav")
        .getByRole("button", { name: "المتابعات", exact: true })
        .click();
      await page.getByRole("button", { name: "إضافة متابعة" }).click();
      const follow = page.locator(".admin-modal");
      await follow
        .locator("select")
        .nth(0)
        .selectOption({ label: "مراجع تجربة الواجهة" });
      await follow.locator("input[type=date]").fill(date);
      await follow.locator("input[type=time]").fill("11:00");
      await follow.getByRole("button", { name: "حفظ المتابعة" }).click();
      await follow.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "تم الإنجاز" }).click();
      await page.getByRole("button", { name: "فتح القائمة" }).click();
      await page
        .locator(".admin-nav")
        .getByRole("button", { name: "إدارة معرض النتائج" })
        .click();
      await page.getByRole("button", { name: "إضافة حالة" }).click();
      const gallery = page.locator(".admin-modal");
      const fixture = await sharp({
        create: { width: 32, height: 32, channels: 3, background: "#eeeeee" },
      })
        .png()
        .toBuffer();
      await gallery
        .locator('input[name="title"]')
        .fill("حالة اختبار غير حقيقية");
      await gallery.locator('input[name="before"]').setInputFiles({
        name: "before.png",
        mimeType: "image/png",
        buffer: fixture,
      });
      await gallery.locator('input[name="after"]').setInputFiles({
        name: "after.png",
        mimeType: "image/png",
        buffer: fixture,
      });
      await gallery
        .locator('input[name="consentReference"]')
        .fill("TEST-CONSENT-ONLY");
      await gallery.locator('input[name="consentConfirmed"]').check();
      await gallery.getByRole("button", { name: "حفظ كمسودة" }).click();
      await gallery.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "نشر", exact: true }).click();
      await page.getByText("منشورة", { exact: true }).waitFor();
      await page.goto(base + "/#results", { waitUntil: "networkidle" });
      const slider = page.locator('.comparison-image input[type="range"]');
      await slider.waitFor({ state: "attached" });
      await slider.focus();
      await slider.press("ArrowRight");
      assert.equal(await slider.inputValue(), "51");
      const labels = await page.locator(".comparison-image").evaluate((el) => ({
        before: el.querySelector(".before-tag").getBoundingClientRect().left,
        after: el.querySelector(".after-tag").getBoundingClientRect().left,
      }));
      assert.ok(
        labels.before > labels.after,
        "before and after labels match the images under the slider",
      );
      assert.deepEqual(pageErrors, []);
    } finally {
      if (browser) await browser.close();
      child.kill("SIGTERM");
      await Promise.race([
        new Promise((resolve) => child.once("exit", resolve)),
        wait(4000),
      ]);
      if (child.exitCode === null) child.kill("SIGKILL");
      await rm(root, { recursive: true, force: true });
    }
  },
);
