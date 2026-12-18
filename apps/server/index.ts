import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { WebSocketServer, WebSocket } from "ws";
import { Encoder } from "../../packages/protocol/delta";
import { World } from "./world";
import { Store } from "./store";
import type { Driver } from "./driver";
const dev = process.argv.includes("--dev"),
  port = Number(process.env.PORT || 4173);
const store = new Store(process.env.DATA_DIR),
  world = new World(store);
const web = resolve("dist/web");
const vite = dev
  ? await (
      await import("vite")
    ).createServer({ server: { middlewareMode: true, hmr: false } })
  : null;
const types: Record<string, string> = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.url === "/health") {
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({ online: world.active().length, tick: world.tick }),
    );
    return;
  }
  if (vite) return vite.middlewares(req, res);
  try {
    let path = new URL(req.url!, "http://local").pathname;
    let file = resolve(web, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(web + sep)) throw Error();
    const data = await readFile(file);
    res.setHeader(
      "content-type",
      types[extname(file)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
const wss = new WebSocketServer({
  server,
  path: "/city",
  maxPayload: 4096,
  perMessageDeflate: false,
});
const sessions = new Map<Driver, WebSocket>();
wss.on("connection", (ws, req) => {
  if (
    req.headers.origin &&
    req.headers.origin !== "http://" + req.headers.host &&
    req.headers.origin !== "https://" + req.headers.host
  ) {
    ws.close(1008);
    return;
  }
  let player: Driver | undefined,
    limit = 0,
    start = Date.now(),
    alive = true;
  const encoder = new Encoder();
  const send = (m: any) => {
    if (ws.readyState !== 1) return;
    if (m.state && ws.bufferedAmount > 128000) return;
    ws.send(JSON.stringify(m.state ? { delta: encoder.pack(m.state) } : m));
  };
  const heartbeat = setInterval(() => {
    if (!alive) return ws.terminate();
    alive = false;
    ws.ping();
  }, 10000);
  ws.on("pong", () => (alive = true));
  ws.on("error", () => ws.terminate());
  ws.on("close", () => {
    clearInterval(heartbeat);
    if (player && sessions.get(player) === ws) {
      sessions.delete(player);
      player.offline = world.tick + 1200;
      player.keys = 0;
      player.send = () => {};
    }
  });
  ws.on("message", (raw) => {
    if (Date.now() - start >= 1000) {
      limit = 0;
      start = Date.now();
    }
    if (++limit > 100) return ws.close(1008);
    try {
      const m = JSON.parse(raw.toString());
      if (!player && m.kind === "enter") {
        if (typeof m.name !== "string" || typeof m.token !== "string") return;
        player = world.enter(m.token, m.name, m.car, send);
        sessions.get(player)?.close(4001, "replaced");
        sessions.set(player, ws);
      } else if (player && sessions.get(player) === ws)
        world.command(player, m);
    } catch (e) {
      send({
        error:
          e instanceof Error && e.message.length < 45 ? e.message : "请求无效",
      });
    }
  });
});
let last = performance.now(),
  lag = 0;
setInterval(() => {
  const now = performance.now();
  lag += Math.min(200, now - last);
  last = now;
  while (lag >= 1000 / 60) {
    lag -= 1000 / 60;
    world.advance();
    if (world.tick % 3 === 0) world.sync();
  }
}, 5).unref();
// Local integration tests bind loopback and inspect the simulation in-process.
export { world, server };
server.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("OVERDRIVE http://127.0.0.1:" + port),
);
