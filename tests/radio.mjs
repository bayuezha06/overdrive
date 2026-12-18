import { start } from "./fixture.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const { url, stop, folder } = await start(17427);
const b = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
let state, profile;
const errors = [],
  notices = [];
const photo = async (name) =>
  p.screenshot({ path: folder + "/" + name + ".png" });
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.on("websocket", (ws) =>
  ws.on("framereceived", ({ payload }) => {
    const m = JSON.parse(payload);
    if (m.delta) state = m.delta.base;
    if (m.user) profile = m.user;
    if (m.notice) {
      notices.push(m.notice);
      console.log(m.notice);
    }
  }),
);
async function until(f, label, ms = 5000) {
  for (let i = 0; i < ms / 25; i++) {
    if (f()) return;
    await wait(25);
  }
  throw Error("Timeout " + label);
}
try {
  console.log(folder);
  await p.goto(url);
  await p.getByLabel("车手昵称").fill("晚风");
  await p.keyboard.press("Enter");
  await p.locator(".hud").waitFor();
  await until(() => state?.feature, "radio", 18000);
  assert.equal(state.feature.start, 3);
  await p.keyboard.press("m");
  await p.locator(".live-race").waitFor();
  await wait(330);
  await photo("16-radio");
  await p.locator(".live-race").click();
  assert(!state.race);
  await p.keyboard.down("w");
  await until(() => state.me.x > 11, "approach");
  await p.keyboard.up("w");
  await p.keyboard.down("s");
  await until(() => state.me.vx < 1, "brake");
  await p.keyboard.up("s");
  await wait(290);
  await photo("17-arrival");
  await p.keyboard.press("e");
  await until(() => state.race?.phase === "集合", "join");
  assert.equal(state.feature.count, 1);
  assert.equal(state.race.bonus, 200);
  await wait(280);
  await photo("18-assembly");
  await until(() => state.race?.phase === "发车", "countdown", 17400);
  await p.keyboard.down("w");
  await until(() => state.race?.phase === "竞速", "race");
  await wait(2600);
  await photo("19-broadcast");
  await until(() => profile.stats.races === 1, "result", 22000);
  await p.keyboard.up("w");
  await wait(350);
  await photo("20-award");
  assert(notices.some((n) => n.includes("含电台加奖")));
  assert(profile.cash >= 5200 + 677);
  assert.deepEqual(errors, []);
  console.log("RADIO PASS", profile.cash);
} finally {
  console.log("last", state?.me.x, state?.me.y, state?.race, errors);
  await b.close();
  stop();
}
