import { start } from "./fixture.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const { url, folder, stop } = await start(17431);
const b = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
console.log(folder);
let s,
  last = 0,
  peak = 0;
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("websocket", (ws) =>
  ws.on("framereceived", ({ payload }) => {
    const m = JSON.parse(String(payload));
    if (m.delta) {
      s = m.delta.base;
      peak = Math.max(peak, s.me.hit);
    }
  }),
);
const frame = async () => {
  for (let i = 0; i < 100; i++) {
    if (s?.tick && s.tick !== last) {
      last = s.tick;
      return s.me;
    }
    await wait(8);
  }
  throw Error("missing snapshot");
};
const angle = (o) =>
  (Math.atan2(o.slip, Math.abs(o.vx * Math.cos(o.a) + o.vy * Math.sin(o.a))) *
    180) /
  Math.PI;
try {
  await p.goto(url);
  await p.getByLabel("车手昵称").fill("白昼");
  await p.keyboard.press("Enter");
  await p.locator(".hud").waitFor();
  await p.keyboard.down("w");
  let steer = "";
  for (let i = 0; i < 145; i++) {
    const o = await frame();
    const aim = o.x < 10 ? 2.45 : 11.8;
    const da =
      Math.atan2(aim - o.y, Math.max(5, o.vx * 0.65)) - o.a - o.steer * 0.18;
    const key = da < -0.065 ? "a" : da > 0.065 ? "d" : "";
    if (steer !== key) {
      if (steer) await p.keyboard.up(steer);
      if (key) await p.keyboard.down(key);
      steer = key;
    }
    if (o.x > 55) break;
  }
  if (steer) await p.keyboard.up(steer);
  console.log("before", s.me.x, s.me.y, s.me.a, peak);
  assert(s.me.vx > 18);
  if (process.env.LINK) {
    const side = () => s.me.vy * Math.cos(s.me.a) - s.me.vx * Math.sin(s.me.a);
    const captures = [],
      timings = [];
    await p.keyboard.down("Space");
    for (const [i, key] of ["d", "a", "d"].entries()) {
      const t = s.tick;
      await p.keyboard.down(key);
      while ((key === "d" ? -1 : 1) * side() < 6 && s.tick - t < 37)
        await frame();
      timings.push({ key, slip: side(), ticks: s.tick - t });
      if (i === 1)
        captures.push(p.screenshot({ path: folder + "/29-link.png" }));
      await p.keyboard.up(key);
    }
    await p.keyboard.up("Space");
    const t = s.tick;
    while (s.tick - t < 28) await frame();
    await p.keyboard.up("w");
    await Promise.all(captures);
    console.log(
      "Linked drift",
      timings,
      "exit",
      s.me.vx,
      "residual",
      side(),
      "hit",
      peak,
    );
    assert(
      timings.every((o) => Math.abs(o.slip) >= 6 && o.ticks < 37) &&
        peak < 1 &&
        s.me.vx > 20 &&
        Math.abs(side()) < 2,
    );
    assert.deepEqual(errors, []);
  } else {
    await p.keyboard.down("Space");
    await p.keyboard.down("d");
    for (let i = 0; i < 19 && angle(s.me) < 27; i++) await frame();
    const before = angle(s.me);
    await p.locator(".drifting").waitFor({ timeout: 700 });
    // Encoding a PNG must not extend the time the handbrake is held.
    const photo = p.screenshot({ path: folder + "/10-drift.png" });
    await p.keyboard.up("Space");
    await p.keyboard.up("d");
    await p.keyboard.down("a");
    const begin = s.tick;
    while (s.tick - begin < 15) await frame();
    await p.keyboard.up("a");
    while (s.tick - begin < 35) await frame();
    await p.keyboard.up("w");
    console.log(
      "onset",
      before,
      "recovered",
      angle(s.me),
      "position",
      s.me.x,
      s.me.y,
      "impact",
      peak,
      "speed",
      Math.hypot(s.me.vx, s.me.vy),
    );
    await photo;
    assert(before > 19 && angle(s.me) < before * 0.45 && peak < 1);
    await p.screenshot({ path: folder + "/23-counter.png" });
    assert.deepEqual(errors, []);
  }
  console.log("DRIFT PASS");
} finally {
  await b.close();
  stop();
}
