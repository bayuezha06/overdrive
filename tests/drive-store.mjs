import { start } from "./fixture.mjs";
import { chromium } from "playwright-core";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
let { url, stop, folder } = await start(17425);
const b = await chromium.launch({ channel: process.env.BROWSER || "chrome" }),
  p = await b.newPage({ viewport: { width: 1366, height: 768 } });
let state,
  u,
  keys = new Set(),
  frames = 0;
p.on("pageerror", console.error);
p.on("websocket", (ws) =>
  ws.on("framereceived", ({ payload }) => {
    const msg = JSON.parse(payload);
    if (msg.delta) {
      state = msg.delta.base;
      frames++;
    }
    if (msg.user) u = msg.user;
    if (msg.notice) console.log(msg.notice);
  }),
);
async function set(want) {
  for (let k of keys) if (!want.includes(k)) await p.keyboard.up(k);
  for (let k of want) if (!keys.has(k)) await p.keyboard.down(k);
  keys = new Set(want);
}
try {
  await p.goto(url);
  await p.getByLabel("车手昵称").fill("蓝湾");
  await p.keyboard.press("Enter");
  await p.locator(".hud").waitFor();
  console.log(folder);
  const perf = p.evaluate(async () => {
    const frames = [];
    const frame = () =>
      new Promise((resolve) => requestAnimationFrame(resolve));
    const start = await frame();
    let last = start;
    while (last - start < 5000) {
      const t = await frame();
      frames.push(t - last);
      last = t;
    }
    frames.sort((a, b) => a - b);
    return {
      fps: Math.round((frames.length * 1000) / (last - start)),
      p95: frames[Math.floor(frames.length * 0.95)],
    };
  });
  let last = 0;
  for (let i = 0; i < 350; i++) {
    await wait(40);
    if (state.tick === last) continue;
    last = state.tick;
    let { x, y, vx, vy, a, steer } = state.me,
      aim = Math.atan2(2.58 - y, Math.max(5, vx * 0.67)),
      delta = aim - a - steer * 0.148;
    let k =
      x + (vx * vx) / 26 + vx * 0.11 >= 95
        ? vx > 1.15
          ? "s"
          : ""
        : vx < 15
          ? "w"
          : "";
    if (i % 20 === 0) console.log([x, y, vx, a].map((n) => n.toFixed(2)));
    if (x > 89 && Math.abs(vx) < 1.52) break;
    if (x < 84) k += delta < -0.072 ? "a" : delta > 0.072 ? "d" : "";
    await set(k);
  }
  await set("");
  console.log("Chrome driving to dealer", await perf);
  await wait(600);
  await p.screenshot({ path: folder + "/park.png" });
  await p.keyboard.press("e");
  await p.getByText("星港车行", { exact: true }).waitFor({ timeout: 3000 });
  await p.locator(".list").nth(1).click();
  await p.getByLabel("车漆3").click();
  await wait(350);
  await p.screenshot({ path: folder + "/shop.png" });
  await p.locator(".price button").click();
  await wait(400);
  assert.equal(u.cash, 1700);
  assert.equal(u.car, 1);
  assert.equal(u.garage[1][0], 3);
  const id = state.me.id;
  await p.reload();
  await p.locator(".hud").waitFor();
  await wait(300);
  assert.equal(state.me.id, id);
  assert.equal(state.me.car, 1);
  assert.equal(u.cash, 1700);
  console.log("DRIVE AND BUY PASS", frames);
} finally {
  await b.close();
  stop();
}
