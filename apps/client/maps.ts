import { places, roads, objects } from "../../packages/map-data";
import { canvas, ink } from "./art/base";
import type { Actor } from "../../packages/protocol";
const raster = new Map<boolean, HTMLCanvasElement>();
function background(full: boolean) {
  const saved = raster.get(full);
  if (saved) return saved;
  const g = canvas(1820, 1080),
    { line, box } = ink(g);
  g.translate(810, 1045);
  g.fillStyle = "#27344c";
  g.fillRect(-797, -1032, 1788, 1056);
  g.fillStyle = "#153d55";
  g.fillRect(329, -1032, 137, 1056);
  if (full)
    for (const o of objects) {
      if (o.w < 5 || o.d < 2) continue;
      box(
        o.x - o.w * 0.5,
        o.y - o.d * 0.5,
        o.w,
        o.d,
        o.type === "office"
          ? "#3a4a62"
          : o.type === "cargo"
            ? "#554457"
            : "#32435a",
      );
    }
  for (let i = 0; i < 130; i++)
    box(
      334 + ((i * 49) % 114),
      -1028 + ((i * 53) % 1044),
      6 + (i % 6),
      1.6,
      "#22536c",
    );
  g.lineCap = "round";
  for (let pass = 0; pass < 2; pass++)
    for (const r of roads)
      line(
        r.a.x,
        r.a.y,
        r.b.x,
        r.b.y,
        pass ? "#8996a7" : "#10192e",
        r.w + (pass ? 0 : 5),
      );
  raster.set(full, g.canvas);
  return g.canvas;
}
export function map(
  el: HTMLCanvasElement,
  p: Actor,
  list: Actor[],
  goal: number,
  full: boolean,
  rotation: number,
  feature?: number,
) {
  let g = el.getContext("2d")!,
    w = el.width,
    h = el.height,
    { box, line, label } = ink(g),
    k = full ? 0.382 : 0.57;
  g.fillStyle = "#13243b";
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate(rotation);
  g.scale(k, k);
  g.translate(full ? -95 : -p.x, full ? 505 : -p.y);
  g.drawImage(background(full), -810, -1045);
  if (places[goal]) {
    const l = places[goal];
    g.setLineDash([7, 9]);
    line(p.x, p.y, l.x, l.y, "#ffcd62", 4);
    g.setLineDash([]);
  }
  for (let l of places) {
    const i = places.indexOf(l);
    g.save();
    g.translate(l.x, l.y);
    g.rotate(-rotation);
    g.scale(1 / k, 1 / k);
    const color = i === goal ? "#ffb449" : i < 3 ? "#4ceaca" : "#fce8ca";
    if (i === feature) {
      const color = "#ffc161";
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          box(9 * x - 2, 9 * y - 1, 5, 2, color);
          box(9 * x - 1, 9 * y - 2, 2, 5, color);
        }
    }
    box(-4, -4, 9, 9, "#142437");
    box(-3, -3, 7, 7, color);
    if (full) {
      let x = i === 4 ? -15 : i === 0 ? -14 : i === 3 ? 13 : 0,
        y = i === 3 ? -32 : i === 0 ? -16 : i === 1 || i === 2 ? 14 : -14;
      if (i === 0) {
        x = -35;
        y = -22;
      }
      if (i === 3) {
        x = 32;
        y = -36;
      }
      if (i === 4) {
        x = 5;
        y = -17;
      }
      if (i === feature)
        box(
          x - l.name.length * 6 - 4,
          y - 8,
          l.name.length * 12 + 8,
          16,
          "#493b34",
        );
      label(l.name, x + 1, y + 1, "#060d1d");
      label(l.name, x, y, i === feature ? "#ffd582" : color);
    }
    g.restore();
  }
  for (let o of list)
    if (o.name || o.police) {
      if (o.siren) {
        const color = performance.now() % 366 < 183 ? "#ff516f" : "#65b8ff";
        box(o.x - 7, o.y - 7, 14, 14, color);
      }
      g.fillStyle = o.name ? "#ff915a" : o.siren ? "#fff9df" : "#65aaff";
      g.fillRect(o.x - 4, o.y - 4, 8, 8);
    }
  g.translate(p.x, p.y);
  g.rotate(p.a);
  g.scale(1 / k, 1 / k);
  g.beginPath();
  g.moveTo(10, 0);
  g.lineTo(-6, 6);
  g.lineTo(-3, 0);
  g.lineTo(-6, -6);
  g.closePath();
  g.strokeStyle = "#0c182d";
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = "#57ffdc";
  g.fill();
  g.restore();
  if (full) {
    for (let [x, y, name] of [
      [130, 173, "老 城 区"],
      [340, 147, "商 业 中 心"],
      [599, 170, "工 业 港 口"],
      [162, 372, "滨 海 大 道"],
    ] as const)
      label(name, x, y, "#ffffff91", 18);
  }
}
