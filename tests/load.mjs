import WebSocket from "ws";
import { setTimeout as wait } from "node:timers/promises";
import { start } from "./fixture.mjs";
const { url, stop } = await start(17424);
const n = Number(process.env.LOAD_N || 32),
  clients = [],
  rows = [],
  time = parseInt(process.env.LOAD_MS || "12000");
try {
  await Promise.all(
    Array.from(
      { length: n },
      (_, i) =>
        new Promise((resolve, reject) => {
          const ws = new WebSocket(url.replace("http", "ws") + "/city");
          clients.push(ws);
          ws.on("open", () =>
            ws.send(
              JSON.stringify({
                kind: "enter",
                name: "Load" + i,
                token: "",
                car: 2,
              }),
            ),
          );
          ws.on("error", reject);
          ws.on("message", (m) => {
            let s = JSON.parse(m).delta?.base;
            if (!s) return;
            if (!rows[i]) {
              rows[i] = {
                frames: 0,
                bytes: 0,
                initial: s.tick,
                gaps: [],
                at: performance.now(),
              };
              resolve();
            }
            let r = rows[i],
              now = performance.now();
            r.last = s.tick;
            r.online = s.online;
            r.frames++;
            r.bytes += m.length;
            r.gaps.push(now - r.at);
            r.at = now;
          });
        }),
    ),
  );
  let id = 0,
    t = performance.now();
  const idler = setInterval(() => {
    id++;
    clients.forEach((ws, j) =>
      ws.send(
        JSON.stringify({
          kind: "input",
          id,
          value:
            id < 55
              ? 1 + (j % 3 === 0 ? 4 : 0)
              : id < 85
                ? 2
                : time > 15000
                  ? ((id + j * 8) % 120 < 86 ? 1 : 2) |
                    ((id + j * 7) % 80 < 24 ? (j % 2 ? 4 : 8) : 0) |
                    ((id + j) % 90 < 8 ? 16 : 0)
                  : 0,
        }),
      ),
    );
  }, 75);
  await wait(time);
  clearInterval(idler);
  const elapsed = (performance.now() - t) / 1000;
  let gaps = rows.flatMap((r) => r.gaps).sort((a, b) => a - b);
  console.log({
    p99ms: gaps[Math.floor(0.99 * gaps.length)],
    maxGap: gaps.at(-1),
    online: rows[0].online,
    seconds: elapsed,
    hz: (rows[0].last - rows[0].initial) / elapsed,
    minSnap: Math.min(...rows.map((r) => r.frames)) / elapsed,
    p95ms: gaps[Math.floor(0.95 * gaps.length)],
    downKiB: rows.reduce((sum, r) => sum + r.bytes, 0) / 1024 / elapsed / n,
  });
  if (rows.some((r) => r.online !== n || r.frames < time * 0.018))
    throw Error("load test incomplete");
} finally {
  for (let c of clients) c.close();
  stop();
}
