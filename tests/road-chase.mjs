// Real-time Chrome. Seed the initial location once, then drive via keyboard
// from client-visible snapshots. No clock acceleration or forced heat.
import { chromium } from "playwright-core";
import { body } from "../packages/physics/index.ts";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const folder = "test-results/" + Date.now();
mkdirSync(folder, { recursive: true });
console.log(folder);
Object.assign(process.env, {
  HOST: "127.0.0.1",
  PORT: "17441",
  DATA_DIR: folder,
});
const { server, world } = await import("../apps/server/index.ts");
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
  });
  let s,
    last = -1,
    pressed = "",
    start,
    peak = 0,
    seen = false,
    shot = 0,
    boxed = false,
    photo = Promise.resolve();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("websocket", (socket) =>
    socket.on("framereceived", ({ payload }) => {
      const m = JSON.parse(String(payload));
      if (m.delta) s = m.delta.base;
    }),
  );
  await page.goto("http://127.0.0.1:17441");
  await page.getByLabel("车手昵称").fill("海风");
  await page.keyboard.press("Enter");
  await page.locator(".hud").waitFor();
  const driver = world.active()[0];
  Object.assign(driver.car, body({ x: -195, y: 16.4 }, 0));
  await wait(350);
  start = s.tick;
  const press = async (keys) => {
    for (const k of pressed) if (!keys.includes(k)) await page.keyboard.up(k);
    for (const k of keys) if (!pressed.includes(k)) await page.keyboard.down(k);
    pressed = keys;
  };
  while (s.tick - start < 60 * 160) {
    if (last === s.tick) {
      await wait(6);
      continue;
    }
    last = s.tick;
    const p = s.me;
    const v = Math.hypot(p.vx, p.vy);
    if (s.heat > peak) {
      seen = true;
      peak = s.heat;
      console.log(
        "heat",
        peak,
        (s.tick - start) / 60,
        p.x.toFixed(1),
        Math.round(v * 3.6),
      );
    }
    if (s.boxed) boxed = true;
    if (seen && !s.law) break;
    if ((s.heat > shot && s.heat >= 3) || (s.boxed && shot === 5)) {
      shot = s.boxed ? 6 : s.heat;
      const file = folder + "/32-chase-" + shot + ".png";
      photo = photo
        .then(() => wait(125))
        .then(() => page.screenshot({ path: file }));
    }
    const error =
      Math.atan2(16.35 - p.y, Math.max(8, p.vx * 0.7)) - p.a - p.steer * 0.15;
    const target = !seen ? 53 : s.heat === 5 ? 0 : 5.35;
    await press(
      (error < -0.06 ? "a" : error > 0.06 ? "d" : "") +
        (target === 0
          ? p.vx > 1
            ? "s"
            : ""
          : v < target
            ? "w"
            : v > target + 1.35
              ? "s"
              : ""),
    );
  }
  await press("");
  await photo;
  await wait(320);
  await page.screenshot({ path: folder + "/33-road-end.png" });
  console.log({
    seconds: (s.tick - start) / 60,
    peak,
    boxed,
    stats: driver.user.stats,
    errors,
  });
  assert(seen && driver.user.stats.busted + driver.user.stats.escaped === 1);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
