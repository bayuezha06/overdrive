// The isolated fixture moves the car to the shop once. All subsequent
// requests use the live UI and authoritative account on a disposable database.
import { chromium } from "playwright-core";
import { body } from "../packages/physics/index.ts";
import { places } from "../packages/map-data/index.ts";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
process.env.HOST = "127.0.0.1";
process.env.PORT = "17440";
const folder = "test-results/" + Date.now();
mkdirSync(folder, { recursive: true });
process.env.DATA_DIR = folder;
console.log(folder);
const { server, world } = await import("../apps/server/index.ts");
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.goto("http://127.0.0.1:17440");
  await page.getByLabel("车手昵称").fill("改装师");
  await page.keyboard.press("Enter");
  await page.locator(".hud").waitFor();
  const driver = world.active()[0];
  Object.assign(driver.car, body(places[2], 0));
  const press = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const confirm = () => page.locator(".price .primary").click();
  const amount = async (n) =>
    page
      .locator(".price b")
      .filter({ hasText: n + " CR" })
      .waitFor();
  const settle = async () =>
    page.locator(".ownership b").filter({ hasText: "当前配置" }).waitFor();
  await page.waitForTimeout(400);
  await page.keyboard.press("e");
  await press("山猫");
  await page.screenshot({ path: folder + "/30-setup.png" });
  await confirm();
  await amount(800);
  await settle();
  assert.deepEqual(driver.car.m.slice(6), [1, 0, 3, 3, 3, 1]);
  await press("还原");
  await confirm();
  await settle();
  await press("山猫");
  await page.getByText("免费装配").waitFor();
  await confirm();
  await settle();
  await press("轮胎");
  await press("雨胎");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.screenshot({ path: folder + "/31-tires.png" });
  await confirm();
  await amount(50);
  await settle();
  assert.equal(driver.car.m[7], 3);
  await page.reload();
  await page.locator(".hud").waitFor();
  const saved = world.active()[0];
  assert.equal(saved.id, driver.id);
  assert.equal(saved.user.cash, 50);
  assert.equal(saved.user.inventory[2][7], 9);
  assert.deepEqual(saved.car.m.slice(6), [1, 3, 3, 3, 3, 1]);
  assert.deepEqual(errors, []);
  console.log("WORKSHOP PASS", saved.car.m, saved.user.cash);
} finally {
  await browser.close();
  server.close();
}
