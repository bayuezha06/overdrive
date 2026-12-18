import {
  terrain,
  network,
  places,
  stopLine,
  rng,
  river,
  bridges,
  type XY,
  offset,
} from "../../../packages/map-data";
import { ink, canvas, bounded, type Pen } from "./base";
const chunks = new Map<string, HTMLCanvasElement>(),
  size = 48,
  K = 8;
// Reuse world-aligned grain. Drawing thousands of tiny marks for every
// newly visible tile was showing up as a spike at speed.
let grain: HTMLCanvasElement | undefined;
function asphaltGrain() {
  if (grain) return grain;
  const g = canvas(384, 384),
    rand = rng(913),
    { box: b } = ink(g);
  for (let i = 0; i < 2400; i++)
    b(
      rand() * 384,
      rand() * 384,
      i % 16 ? 1 + rand() * 2 : 5 + rand() * 5,
      1,
      i % 3 ? "#01082729" : "#f8dbbe24",
    );
  return (grain = g.canvas);
}
function tile(x: number, y: number) {
  const k = x + ":" + y;
  if (chunks.has(k)) return chunks.get(k)!;
  const g = canvas(size * K, size * K),
    rand = rng(x + 9021 * y + 177),
    { box: b, line: l, label: t } = ink(g);
  g.translate(-x * K, -y * K);
  b(x * K, y * K, 384, 384, "#555870");
  for (let j = y * K; j < (y + size) * K; j += 16)
    for (let i = x * K; i < (x + size) * K; i += 16) {
      b(i, j, 15, 15, rand() > 0.75 ? "#67697e" : "#62657a");
      b(i, j, 14, 1, "#74778c");
    }
  // Paving bands follow district materials. All marks are stable in world space.
  const freight = x >= 432,
    old = x < -144 && y < -144;
  for (let j = y * K; j < (y + size) * K; j += 32) {
    for (let i = x * K; i < (x + size) * K; i += 32) {
      if (freight) {
        b(i, j, 32, 31, "#53596f");
        b(i, j, 31, 1, "#737784");
        b(i, j, 1, 31, "#41485f");
        for (const dx of [2, 29])
          for (const dy of [2, 29]) b(i + dx, j + dy, 1, 1, "#2d3448");
      } else if (old) {
        for (let k = 0; k < 4; k++) {
          b(i, j + k * 8, 32, 1, "#403e56a1");
          b(i + (k % 2) * 8, j + k * 8 + 1, 1, 7, "#443e5761");
          b(i + 16 + (k % 2) * 8, j + k * 8 + 1, 1, 7, "#443e5761");
        }
        b(i + 3, j + 5, 7, 1, "#c7b5a238");
      } else if ((j / K + y) % 16 === 0) {
        b(i, j, 32, 3, "#43476288");
        b(i, j + 1, 32, 1, "#a8b4b866");
      }
    }
  }
  if (x > 720 && x < 870 && y > -500 && y < -375) {
    for (const X of [778, 819]) {
      const Y = -414;
      b(X * K, Y * K, 22 * K, 2, "#e6ae55");
      for (let j = 0; j < 22; j++)
        l((X + j) * K, Y * K - 2, (X + j) * K + 5, Y * K - 8, "#df9d47", 2);
    }
    for (const X of [781, 833]) {
      b(X * K, -398 * K, 14 * K, 1, "#f6c77d");
      for (let i = 0; i <= 4; i++)
        b(X * K + 28 * i, -398 * K, 1, 42, "#dcb373");
      t("PORT  /  07", X * K + 56, -391 * K, "#ffcf77");
    }
  }
  const p = { x: x + 24, y: y + 24 },
    rs = network.near(p, 38).filter((r) => offset(p, r) < 48);
  // Paved forecourts, loading aprons and individual tree grates.
  for (const o of terrain.near(p, 36)) {
    const X = o.x * K,
      Y = o.y * K;
    if (o.type === "tree" || o.type === "palm") {
      b(X - 7, Y - 7, 14, 14, "#959996");
      b(X - 6, Y - 6, 12, 12, "#233244");
      for (let i = -4; i < 6; i += 2) b(X + i, Y - 5, 1, 10, "#385758");
    } else if (o.type === "shed" || o.type === "cargo") {
      const x = X - o.w * 4,
        y = Y - o.d * 4;
      b(x - 3, y - 3, o.w * 8 + 6, o.d * 8 + 6, "#343a4b");
      b(x - 3, Y + o.d * 4 + 2, o.w * 8 + 6, 1, "#f7b549");
      for (const dx of [-3, o.w * 8 + 2])
        b(x + dx, y - 3, 1, o.d * 8 + 6, "#f7b549");
    } else if (o.type === "office" || o.type === "shop") {
      const w = o.w * 4,
        d = o.d * 4;
      b(X - w - 4, Y - d - 4, w * 2 + 8, d * 2 + 12, "#373b56");
      b(X - w - 3, Y + d, w * 2 + 6, 7, "#8a898c");
      b(X - w - 3, Y + d + 5, w * 2 + 6, 1, "#b2afa0");
    }
  }
  if (Math.abs(p.x - 245) < 54 && Math.abs(p.y) < 44) {
    g.save();
    g.translate(245 * K, 1.1 * K);
    for (const sign of [-1, 1]) {
      const x = sign === 1 ? 42 : -156;
      b(x, -36, 114, 31, "#373954");
      b(x + 1, -36, 112, 28, "#b2b1a4");
      b(x + 3, -34, 108, 24, "#255854");
      for (let i = 0; i < 108; i += 3) {
        b(x + i + 3, -34 + ((i * 3) % 7), 3, 11, i % 4 ? "#347460" : "#40855e");
        b(x + i + 3, -21 + ((i * 7) % 9), 3, 3, i % 2 ? "#a9c565" : "#f67a66");
      }
    }
    for (let i = 0; i < 128; i++) {
      g.rotate(Math.PI / 64);
      for (const [r, w, c] of [
        [49, 4, "#383958"],
        [46, 4, "#c4b394"],
        [42, 3, "#364357"],
        [39, 4, "#72a39f"],
        [35, 7, "#2a4d5c"],
      ] as const)
        b(0, -r, 4, w, c);
      if (i % 8 === 0) {
        b(-1, -46, 2, 12, "#e7c486");
        b(-1, -45, 2, 3, "#ffedd1");
      }
    }
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      for (let k = 0; k < 12; k++) {
        b(-k / 2, -49 + k, k, 1, "#ffcf85");
        b(0, -49 + k, k / 2, 1, "#9e7151");
      }
    }
    b(-16, 19, 32, 16, "#b5a897");
    for (let i = 0; i < 4; i++) b(-16, 20 + i * 4, 32, 1, "#766e76");
    g.restore();
  }
  if (Math.abs(p.x - 189) < 40 && Math.abs(p.y + 630) < 40) {
    for (let i = 0; i < 4; i++) {
      const r = 45 - i * 3;
      b(189 * K - r, -630 * K - r, r * 2, r * 2, i % 2 ? "#8d8892" : "#414660");
    }
  }
  b(329 * K, -1032 * K, 137 * K, 1060 * K, "#114762");
  b(-1200 * K, 23 * K, 2600 * K, 500 * K, "#10445c");
  b(-1200 * K, -1500 * K, 2600 * K, 468 * K, "#15435a");
  b(992 * K, -1200 * K, 500 * K, 1400 * K, "#16445e");
  b(-1100 * K, -1200 * K, 303 * K, 1400 * K, "#16445e");
  for (let pass = 0; pass < 3; pass++)
    for (let r of rs) {
      let a = r.a.x * K,
        d = r.a.y * K,
        e = r.b.x * K,
        f = r.b.y * K,
        w = r.w * K;
      g.lineCap = "round";
      l(
        a,
        d,
        e,
        f,
        ["#24283e", "#a4a4a3", "#3f435a"][pass],
        w + [9, 6, 0][pass],
      );
    }
  for (let r of rs) {
    g.save();
    g.translate(r.a.x * K, r.a.y * K);
    g.rotate(Math.atan2(r.dy, r.dx));
    const w = (r.w * K) / 2,
      near = stopLine(r.b, r.a),
      far = stopLine(r.a, r.b),
      start = near ? (near - 2.25) * K : 0,
      end = r.len * K - (far ? (far - 2.25) * K : 0);
    if (end > start) {
      for (let sign of [-1, 1]) {
        let y = sign * (w - 4);
        b(start, y, end - start, 1, "#acadb2");
        if (w >= 48) {
          g.setLineDash([16, 21]);
          l(start, y / 2, end, y / 2, "#bbb9b7", 1.5);
          g.setLineDash([]);
        }
        if (w > 32) b(start, sign * 1.7, end - start, 1, "#f7b859");
      }
      if (w <= 32) {
        g.setLineDash([15, 20]);
        l(start, 0, end, 0, "#ecc063", 1.5);
        g.setLineDash([]);
      }
      for (let i of [near ? start : 0, end !== r.len * K ? end - 13 : 0])
        if (i) {
          for (let j = -w + 6; j < w - 5; j += 8) b(i, j, 13, 4, "#d0d0c6");
          if (i === start) b(i + 17, -w + 4, 2, w - 5, "#e4e0cd");
          else b(i - 6, 1, 2, w - 5, "#e4e0cd");
        }
      for (let i = Math.max(105, start + 58); i < end - 35; i += 300) {
        b(i, w * 0.29, 17, 3, "#b2b5b9");
        l(i + 17, w * 0.29, i + 11, w * 0.29 - 4, "#b2b5b9", 3);
        l(i + 17, w * 0.29, i + 11, w * 0.29 + 5, "#b2b5b9", 3);
        if (i + 61 >= end) continue;
        b(i + 48, -w + 5, 13, 6, "#242b40");
        for (let j = 0; j < 6; j++) b(i + 49 + j * 2, -w + 6, 1, 4, "#555974");
      }
    }
    // Iron drain covers and broken resurfacing seams outside junctions.
    for (let i = Math.max(start + 37, 156); i < end - 50; i += 434) {
      const y = -Math.floor(w * 0.62);
      b(i - 4, y - 3, 9, 7, "#292f47");
      b(i - 3, y - 4, 7, 9, "#292f47");
      b(i - 3, y - 2, 7, 5, "#51556b");
      b(i - 2, y - 3, 5, 7, "#51556b");
      for (let k = -2; k <= 2; k += 2) b(i + k, y - 2, 1, 5, "#252c43");
      b(i - 2, y - 4, 5, 1, "#777b88");
      for (let k = 0; k < 4; k++)
        b(i + 32 + k * 2, w * 0.61 + k * 1.5, 3, 1, "#24283b79");
    }
    g.restore();
  }
  for (let o of places) {
    if (o.kind === "start") {
      for (let i = -11; i < 11; i++)
        for (let j = 0; j < 2; j++)
          b(
            o.x * K + j * 4,
            o.y * K + i * 4,
            4,
            4,
            (i + j) % 2 ? "#c6c5b9" : "#242c45",
          );
      t("START", o.x * K - 26, o.y * K - 12, "#ffcf73");
    }
    if (o.y !== 0 || Math.abs(p.x - o.x) > 55 || Math.abs(p.y) > 48) continue;
    g.save();
    g.translate(o.x * K, 0);
    b(-120, -38, 219, 72, "#464962");
    b(-118, -48, 186, 10, "#98969c");
    for (let j = -116; j < 65; j += 8) b(j, -47, 1, 9, "#717382");
    for (let j = -92; j < 59; j += 24) {
      b(j, -32, 1, 41, "#abaeb4");
      b(j, -32, 23, 1, "#acaeb8");
      b(j + 4, -30, 15, 2, "#212538");
      b(j + 4, -31, 15, 1, "#ffd25a");
    }
    for (let j = 65; j < 89; j += 6) l(j, -30, j - 13, 7, "#dbb16e", 1);
    b(-119, 31, 86, 2, "#eeb35e");
    b(57, 31, 43, 2, "#eeb35e");
    t("P", -19, 18, "#dee4d6");
    l(0, 16, 0, 28, "#c5cad3", 2);
    l(0, 28, 4, 24, "#c5cad3", 2);
    l(0, 28, -4, 24, "#c5cad3", 2);
    g.restore();
  }
  g.drawImage(asphaltGrain(), x * K, y * K);
  return bounded(chunks, k, g.canvas, 65);
}
let pending = false;
// Draw one upcoming chunk per idle period, never block on the scheduler.
// The visible path still works when requestIdleCallback is unavailable.
export function prepareRoad(p: XY, vx: number, vy: number, r: number) {
  if (pending || !window.requestIdleCallback || vx * vx + vy * vy < 36) return;
  const px = p.x + vx * 0.55,
    py = p.y + vy * 0.55;
  for (let x = Math.floor((px - r) / size) * size; x <= px + r; x += size)
    for (let y = Math.floor((py - r) / size) * size; y <= py + r; y += size) {
      if (chunks.has(x + ":" + y)) continue;
      pending = true;
      window.requestIdleCallback((deadline) => {
        pending = false;
        if (deadline.timeRemaining() > 2) tile(x, y);
      });
      return;
    }
}
export function ground(g: Pen, p: XY, r: number, time: number) {
  for (let x = Math.floor((p.x - r) / 48) * 48; x <= p.x + r; x += 48)
    for (let y = Math.floor((p.y - r) / 48) * 48; y <= p.y + r; y += 48) {
      g.drawImage(tile(x, y), x, y, size + 0.035, size + 0.035);
    }
  if (p.y + r > 23 || Math.abs(p.x - 400) < r + 70) {
    for (let j = 0; j < 440; j++) {
      let x =
          Math.floor(p.x / 32) * 32 +
          ((j * 13.31) % 160) -
          68 +
          Math.sin(time + j),
        y = Math.floor(p.y / 32) * 32 + ((j * 23.21) % 160) - 68;
      if (y > 23 || (river(x) && bridges.every((v) => Math.abs(v - y) > 8))) {
        g.fillStyle = j % 4 ? "#56cfc450" : "#94e5d480";
        g.fillRect(x, y, 0.36 + (j % 3), 0.12);
      }
    }
  }
}
