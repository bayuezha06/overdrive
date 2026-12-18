import { start } from "./fixture.mjs";
import { chromium } from "playwright-core";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import { Decoder } from "../packages/protocol/delta.ts";
const { url, stop, folder } = await start(17426);
const b = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: [
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
  ],
});
const errors = [];
const pause = async (fn, tag, ms = 6000) => {
  for (let i = 0; i < ms / 25; i++) {
    if (fn()) return;
    await sleep(25);
  }
  throw Error("timeout " + tag);
};
async function client(name, delayed) {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const c = { p, epochs: 0, n: 0, stages: new Set(), notices: [] };
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const jitter = [15, 75, 35, 70, 23, 81, 45, 20, 35];
  await p.routeWebSocket("**/city", (ws) => {
    c.epochs++;
    let decoder = new Decoder(),
      pending = false,
      at = 0,
      i = 0;
    const backend = ws.connectToServer();
    c.cut = async () => {
      pending = true;
      await backend.close();
      await ws.close({ code: 1012, reason: "network test" });
    };
    ws.onMessage((msg) => {
      if (!pending) backend.send(msg);
    });
    backend.onMessage((msg) => {
      const now = performance.now();
      at = Math.max(at + 1, now + (delayed ? jitter[i++ % jitter.length] : 0));
      setTimeout(() => {
        if (pending) return;
        const m = JSON.parse(String(msg));
        if (m.delta) {
          c.s = decoder.unpack(m.delta);
          c.n++;
          if (c.s.law) c.stages.add(c.s.law);
        }
        if (m.notice) c.notices.push(m.notice);
        if (m.user) c.u = m.user;
        ws.send(msg);
      }, at - now);
    });
  });
  await p.goto(url);
  await p.getByLabel("车手昵称").fill(name);
  await p.keyboard.press("Enter");
  await p.locator(".hud").waitFor({ timeout: 5000 });
  return c;
}
try {
  const a = await client("白浪", true),
    d = await client("风铃", false);
  console.log(folder);
  await pause(() => d.s.online === 2 && a.s.online === 2, "connect");
  const id = a.s.me.id;
  await a.p.keyboard.press("F3");
  await d.p.keyboard.down("w");
  await sleep(1150);
  await d.p.keyboard.up("w");
  await pause(
    () => a.s.others.find((o) => o.name === "风铃")?.vx > 3,
    "movement",
  );
  console.log(await a.p.locator(".diag").innerText());
  await a.p.screenshot({ path: folder + "/12-jitter.png" });
  const prev = a.epochs;
  await a.cut();
  await a.p.locator(".veil").waitFor({ timeout: 1000 });
  await a.p.screenshot({ path: folder + "/13-reconnect.png" });
  await pause(() => d.s.online === 1, "peer disconnect");
  await pause(
    () => a.epochs > prev && d.s.online === 2 && a.s.online === 2,
    "resume",
  );
  await a.p.locator(".veil").waitFor({ state: "detached", timeout: 3000 });
  await sleep(500);
  assert.equal(a.s.me.id, id);
  assert(a.s.others.some((o) => o.name === "风铃"));
  await a.p.keyboard.down("w");
  await pause(() => a.s.me.vx > 5, "input after resume");
  await a.p.keyboard.up("w");
  await a.p.screenshot({ path: folder + "/14-resumed.png" });
  console.log("epochs", a.epochs, "frames", a.n, "errors", errors);
  assert.deepEqual(errors, []);
  console.log("JITTER PASS");
} finally {
  await b.close();
  stop();
}
