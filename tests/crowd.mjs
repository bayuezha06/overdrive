// A real production client and 31 separate local WS connections, no injected state.
import { start } from "./fixture.mjs";
import { Decoder } from "../packages/protocol/delta.ts";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import WebSocket from "ws";
const { url, stop, folder } = await start(17439);
console.log(folder);
const peers = [],
  errors = [];
const b = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
try {
  const page = await b.newPage({ viewport: { width: 1440, height: 810 } });
  const decoder = new Decoder();
  let state,
    count = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("websocket", (w) =>
    w.on("framereceived", ({ payload }) => {
      const m = JSON.parse(String(payload));
      if (!m.delta) return;
      state = decoder.unpack(m.delta);
      if (state.online === 32) {
        count++;
      }
    }),
  );
  await page.goto(url);
  await page.getByLabel("车手昵称").fill("南堤");
  await page.keyboard.press("Enter");
  await page.locator(".hud").waitFor();
  for (let i = 0; i < 31; i++) {
    const ws = new WebSocket(url.replace("http", "ws") + "/city");
    peers.push(ws);
    await new Promise((res, rej) => {
      ws.on("error", rej);
      ws.on("open", () =>
        ws.send(
          JSON.stringify({
            kind: "enter",
            token: "",
            name: "T" + (i + 1),
            car: [0, 2, 5][i % 3],
          }),
        ),
      );
      ws.on("message", (msg) => {
        const o = JSON.parse(msg);
        if (o.error) rej(Error(o.error));
        if (o.user) res();
      });
      ws.on("close", () => rej(Error("connection rejected")));
    });
  }
  await wait(650);
  assert.equal(state.online, 32);
  await page.keyboard.press("F3");
  await page.locator(".diag").waitFor();
  const id0 = state.tick;
  let id = 0;
  const timer = setInterval(() => {
    id++;
    peers.forEach((ws, i) => {
      const phase = (id + i * 3) % 64;
      const k =
        (phase < 15 ? 1 : phase < 28 ? 2 : phase < 44 ? 16 : 0) |
        (phase < 28 ? (i % 2 ? 4 : 8) : 0) |
        ((i + id) % 22 < 3 ? 64 : 0);
      ws.send(JSON.stringify({ kind: "input", id, value: k }));
    });
  }, 75);
  try {
    await page.evaluate(() => {
      window.visible = [];
      window.samples = [];
      let last = 0;
      requestAnimationFrame(function sample(t) {
        if (last) {
          window.samples.push(t - last);
          window.visible.push(
            Number(document.querySelector(".diag").dataset.visible),
          );
        }
        last = t;
        requestAnimationFrame(sample);
      });
    });
    await wait(10000);
    const frames = await page.evaluate(() => window.samples);
    const visible = await page.evaluate(() => window.visible);
    const peak = Math.max(...visible),
      low = Math.min(...visible),
      avg = visible.reduce((s, v) => s + v, 0) / visible.length;
    const dt = frames.reduce((s, v) => s + v, 0);
    frames.sort((a, b) => a - b);
    const fps = (frames.length * 1000) / dt;
    console.log({
      profiles: state.online,
      seconds: dt / 1000,
      hz: ((state.tick - id0) * 1000) / dt,
      fps,
      p95: frames[Math.floor(frames.length * 0.95)],
      p99: frames[Math.floor(frames.length * 0.99)],
      long: frames.filter((v) => v > 34).length,
      visiblePlayers: { low, peak, average: avg },
      errors,
    });
    await page.screenshot({ path: folder + "/28-crowd.png" });
    assert.equal(state.online, 32);
    assert(peak >= 20 && count > 175 && fps > 0);
    assert.deepEqual(errors, []);
  } finally {
    clearInterval(timer);
  }
} finally {
  for (const ws of peers) ws.close();
  await b.close();
  stop();
}
