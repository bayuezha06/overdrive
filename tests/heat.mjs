// Accelerate the two distant score boundaries in a disposable server only.
// No public commands or query strings can seed the chase.
import { chromium } from "playwright-core";
import { body } from "../packages/physics/index.ts";
import { mkdirSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
process.env.HOST = "127.0.0.1";
process.env.PORT = "17437";
const folder = "test-results/" + Date.now();
mkdirSync(folder, { recursive: true });
process.env.DATA_DIR = folder;
console.log(folder);
const { server, world } = await import("../apps/server/index.ts");
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
});
try {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:17437");
  await page.getByLabel("车手昵称").fill("蓝调");
  await page.keyboard.press("Enter");
  await page.locator(".hud").waitFor();
  const p = world.active()[0],
    c = p.car,
    cash = p.user.cash;
  const police = world.traffic.bots.filter((b) => b.police).slice(0, 5);
  world.traffic.bots = police;
  Object.assign(c, body({ x: 2, y: 12 }, 0), { vx: 9 });
  Object.assign(p, {
    law: "追逐",
    heat: 3,
    elapsed: 4480,
    lastSeen: world.tick,
    sight: { x: c.x, y: c.y, vx: 9, vy: 0 },
  });
  const { roads } = await import("../packages/map-data/index.ts");
  const seg = roads.find((r) => r.a.x === -104 && r.a.y === 12);
  police.forEach((b, i) =>
    Object.assign(
      b,
      { a0: seg.a, b0: seg.b, u: 94 - i * 5.4 },
      body({ x: -10 - i * 5.4, y: [12, 9, 15, 11, 16][i] }, 0),
      { vx: 8, target: i < 3 ? p.id : undefined, unit: i < 3 ? i : undefined },
    ),
  );
  await page.keyboard.down("w");
  await page.locator('[aria-label="4星"]').waitFor({ timeout: 2600 });
  await wait(280);
  await page.screenshot({ path: folder + "/24-four.png" });
  assert.equal(p.heat, 4);
  p.elapsed = 6580;
  await page.locator('[aria-label="5星"]').waitFor({ timeout: 2600 });
  await wait(360);
  await page.screenshot({ path: folder + "/25-five.png" });
  assert.equal(p.heat, 5);
  assert.equal(
    police.filter((b) => b.target === p.id && b.siren && b.m[0] === 6).length,
    5,
  );
  console.log(
    "pursuit",
    p.heat,
    Math.round(c.x),
    police.map((b) => [b.unit, Math.round(b.x), Math.round(b.y)]),
  );
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  for (let i = 0; i < 390 && c.vx > 1; i++) await wait(15);
  await page.keyboard.up("s");
  await page.keyboard.down("Space");
  await page.keyboard.down("g");
  for (let i = 0; i < 100 && p.law; i++) {
    if (p.give > 35 && !page.saved) {
      page.saved = true;
      await page.screenshot({ path: folder + "/26-yield.png" });
    }
    await wait(80);
  }
  console.log("settle", c.x, c.y, c.vx, c.vy, p.control, p.give, p.keys, p.law);
  assert.equal(p.user.stats.busted, 1);
  assert(page.saved, "surrender meter was not observed");
  assert.equal(p.user.cash, cash - 800);
  assert(police.every((b) => !b.target && !b.siren));
  await wait(300);
  await page.screenshot({ path: folder + "/27-fine.png" });
  assert.match(await page.locator(".hud").innerText(), /主动认罚/);
  assert.deepEqual(errors, []);
  console.log(
    "HEAT PASS",
    p.user.stats,
    p.user.cash,
    await page.locator(".hud").innerText(),
  );
} finally {
  await browser.close();
  server.close();
}
