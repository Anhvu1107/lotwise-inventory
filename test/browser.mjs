import { chromium } from "playwright-core";
import serve from "@fastify/static";
import { createApi } from "../src/server.ts";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch(
  process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
);
try {
  for (const width of [1360, 390]) {
    const app = createApi();
    await app.register(serve, {
      root: resolve(process.env.TEST_DEMO ? "demo-dist" : "dist"),
    });
    const local = await app.listen({ host: "127.0.0.1", port: 0 });
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    try {
      page.setDefaultTimeout(5500);
      const errors = [];
      const demo = Boolean(process.env.TEST_DEMO);
      const storageKey = "lotwise-inventory:v1";
      let dropped = false;
      let repeats = 0;
      if (!demo) {
        // Discard the first success after the server has committed. Require a safe replay.
        await page.route("**/api/inventory", async (route) => {
          if (route.request().method() !== "POST" || dropped)
            return route.continue();
          const res = await route.fetch();
          assert.equal(res.status(), 200);
          dropped = true;
          return route.abort("failed");
        });
        page.on("response", (r) => {
          if (r.headers()["idempotency-replayed"] === "true") repeats++;
        });
      }
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url() + " " + r.status());
      });
      await page.goto(process.env.DEMO_URL || local, { timeout: 30000 });
      await page.locator("h1").waitFor();
      await page
        .getByText(demo ? "Local demo" : "Connected · SQLite", { exact: false })
        .waitFor();
      await page.evaluate(() => document.fonts.ready);
      const layout = async () =>
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "Horizontal overflow at " + width,
        );
      await layout();
      if (process.env.CAPTURE) {
        mkdirSync("docs", { recursive: true });
        await page.screenshot({
          path:
            width > 400
              ? "docs/preview.png"
              : "../" + process.env.CAPTURE + "-mobile.png",
          fullPage: true,
        });
      }
      const click = async (name) =>
        page.getByRole("button", { name, exact: true }).first().click();
      const see = async (text) =>
        page.getByText(text, { exact: false }).first().waitFor();
      await click("Hold ES-18");
      await see("Quarantined ES-18");
      await click("Release ES-18");
      await see("Released ES-18");
      await click("Issue stock");
      await see("Issued 18");
      await click("Receive");
      await page.getByLabel("Lot code").fill("ES-25");
      await click("Receive stock");
      await see("Received 1");
      await layout();
      await page.locator("[aria-busy=false]").waitFor();
      if (!demo) {
        assert.equal(dropped, true);
        assert.equal(repeats, 1);
      }
      const revision = await page.locator("footer span").innerText();
      assert.match(revision, /v[1-9]/);
      await page.reload();
      await page.getByText(revision, { exact: true }).waitFor();
      if (demo) {
        await page.evaluate((key) => {
          localStorage.setItem("other-sample", "kept");
          localStorage.setItem(key, JSON.stringify({ version: 1, state: {} }));
        }, storageKey);
        await page.reload();
        await see("Cannot read saved data");
        page.once("dialog", (d) => d.accept());
        await click("Reset demo");
        await page.locator("h1").waitFor();
        assert.equal(
          await page.evaluate(() => localStorage.getItem("other-sample")),
          "kept",
        );
        assert.equal(
          await page.evaluate((key) => localStorage.getItem(key), storageKey),
          null,
        );
      }
      assert.deepEqual(errors, []);
      console.log("Passed at " + width + "px");
    } finally {
      await page.close();
      await app.close();
    }
  }
} finally {
  await browser.close();
}
