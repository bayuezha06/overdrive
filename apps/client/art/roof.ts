import { address } from "./elevations";
import { ink, canvas, bounded, type Pen } from "./base";
import { rng, type Obj } from "../../../packages/map-data";
import type { Sky } from "./lighting";
const navy = "#172340",
  light = "#d7d7c7",
  rust = "#a2604a";
export const tiled = (o: Obj) =>
  o.type === "shop" &&
  o.n !== 9 &&
  ([1, 3, 6].includes(o.n) || address(o) % 5 === 0);
export function roofSurface(c: Pen, o: Obj) {
  const { box: b, line: l, label: t } = ink(c),
    w = c.canvas.width,
    h = c.canvas.height;
  const id = address(o),
    rand = rng(id);
  if (tiled(o)) {
    const brick = o.n === 6 || id % 3 === 0;
    const pitch = brick
      ? ["#af6553", "#783e42", "#d38665", "#94484a"]
      : ["#49638a", "#273752", "#7189a1", "#354a70"];
    b(0, 0, w, h, navy);
    for (let x = 2; x < w - 5; x += 6) {
      for (let y = 2; y < h - 4; y += 6) {
        const u = y < h / 2;
        b(x, y, 6, 6, pitch[u ? 1 : 3]);
        b(x + 1, y, 4, 5, pitch[u ? 3 : 0]);
        b(x + 2, y, 2, 5, pitch[u ? 0 : 2]);
        b(x + 1, y, 5, 1, rand() > 0.84 ? pitch[2] : pitch[1]);
      }
    }
    for (let y of [h * 0.5 - 4, 1, h - 6]) {
      b(0, y, w, 6, navy);
      b(1, y, w - 2, 3, pitch[0]);
      b(2, y, w - 4, 1, pitch[2]);
      for (let x = 7; x < w; x += 10) b(x, y, 1, 4, pitch[1]);
    }
    for (let x of [0, w - 4]) {
      b(x, 0, 4, h, navy);
      b(x + 1, 0, 1, h, pitch[2]);
    }
    return true;
  }
  if (o.type === "shed") {
    b(0, 0, w, h, navy);
    for (let x = 2; x < w - 3; x += 5) {
      b(x, 2, 4, h - 4, "#56667c");
      b(x, 3, 1, h - 6, "#a7b1bb");
    }
    for (let y = 10; y < h - 16; y += 34) {
      b(2, y, w - 4, 3, navy);
      for (let x = 10; x < w - 32; x += 34) {
        b(x, y + 3, 28, 13, navy);
        b(x + 2, y + 4, 24, 8, "#6296a4");
        b(x + 2, y + 5, 24, 2, "#acdcda");
        b(x + 13, y + 4, 2, 9, navy);
      }
    }
    b(1, h - 5, w - 2, 4, "#e29047");
    return true;
  }
  if (o.type === "office" || o.type === "shop") {
    b(0, 0, w, h, navy);
    b(1, 1, w - 2, h - 2, "#9ba4ad");
    b(3, 4, w - 6, h - 8, "#303950");
    b(7, 10, w - 14, h - 15, ["#6a778a", "#5a6975", "#78747e"][id % 3]);
    for (let i = 8; i < w - 7; i += 12) b(i, 10, 1, h - 16, "#23315248");
    for (let y = 12; y < h - 6; y += 12) b(8, y, w - 15, 1, "#24374a49");
    if (o.type === "office") {
      b(5, 5, w - 10, 2, "#81ece9");
      if (id % 3 === 0) {
        for (let i = 0; i < 176; i++) {
          const a = (i * Math.PI) / 88;
          b(
            w * 0.5 + 28 * Math.cos(a),
            h * 0.5 + 28 * Math.sin(a),
            2,
            2,
            "#f6c561",
          );
        }
        for (let x of [-10, 6]) b(w * 0.5 + x, h * 0.5 - 14, 5, 28, light);
        b(w * 0.5 - 9, h * 0.5 - 2, 18, 5, light);
      } else {
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 3; i++) {
            const x = w * 0.46 + i * w * 0.15,
              y = h * 0.26 + j * 25;
            b(x + 1, y + 3, w * 0.14, 21, navy);
            b(x, y, w * 0.14, 20, "#7aabc5");
            for (let k = 0; k < 3; k++)
              b(x + 1, y + 1 + k * 6, w * 0.14 - 2, 5, "#334669");
            b(x + 5, y + 2, 2, 16, "#7197bd");
          }
      }
    } else {
      for (let i = 0; i < 9; i++) {
        let x = 11 + (i * (w - 23)) / 9,
          y = h - 17;
        b(x, y, 11, 8, rust);
        b(x + 2, y, 10, 7, "#325a5a");
        for (let j = 0; j < 8; j++)
          b(
            x + rand() * 10,
            y - 4 + rand() * 6,
            3,
            3,
            j % 2 ? "#548a66" : "#93b374",
          );
      }
      if (id % 2) {
        b(w * 0.49, 16, w * 0.33, 29, navy);
        for (let j = 0; j < 3; j++)
          b(w * 0.49 + 2, 18 + j * 8, w * 0.33 - 4, 6, "#7297ac");
        b(w * 0.63, 16, 2, 28, navy);
      } else {
        for (let x = 14; x < w - 16; x += 7) {
          b(x, 18, 5, 19, "#263550");
          b(x, 18, 3, 18, rand() > 0.5 ? "#afb7bf" : "#a59294");
        }
        b(13, 15, w - 19, 3, "#59667b");
      }
    }
    for (let i = 0; i < 3; i++) {
      b(16 + i * 5, 7, 3, h * 0.55, "#344155");
      b(16 + i * 5, 7, 1, h * 0.55, light);
    }
    b(0, h - 5, w, 4, "#a9aeb2");
    b(0, h - 3, w, 2, "#33465a");
    return true;
  }
  return false;
}
const caps = new Map<string, HTMLCanvasElement>();
// Raised lift rooms and tanks use their own horizontal slices.
function utility(type: string, z: number) {
  const key = type + z;
  const old = caps.get(key);
  if (old) return old;
  const g = canvas(60, 48),
    { box: b, line: l } = ink(g);
  if (type === "tank") {
    const cyl = (r: number, color: string) => {
      for (let j = -r; j <= r; j++) {
        const half = Math.round(Math.sqrt(r * r - j * j));
        b(30 - half, 24 + j, half * 2 + 1, 1, color);
      }
    };
    if (z < 6) {
      for (const x of [19, 39]) for (const y of [13, 33]) b(x, y, 3, 3, navy);
    } else {
      cyl(16, navy);
      cyl(15, [6, 12, 18].includes(z) ? "#4c607a" : "#a5b1b2");
      b(19, 33, 8, 2, light);
      if (z === 19) {
        cyl(14, light);
        cyl(11, "#8492a5");
        cyl(4, navy);
        cyl(3, "#c8ced7");
      }
    }
  } else {
    b(2, 4, 56, 40, navy);
    b(3, 4, 54, 39, z === 15 ? "#cebdaa" : "#7b8094");
    b(5, 4, 1, 39, "#d8cdad");
    if (z < 14) {
      b(10, 40, 10, 4, "#36405c");
      if (z === 6) b(17, 42, 2, 2, "#ffce87");
      b(32, 40, 17, 4, z % 2 ? "#273856" : "#a2a6a9");
    } else {
      b(6, 7, 48, 32, "#424d64");
      for (let i = 0; i < 3; i++) {
        b(10 + 14 * i, 11, 12, 21, navy);
        b(11 + 14 * i, 12, 10, 19, "#88a0ac");
        for (let j = 0; j < 5; j++) b(12 + 14 * i, 14 + j * 3, 8, 2, "#43556b");
      }
    }
  }
  return bounded(caps, key, g.canvas, 80);
}
const fittings = new Map<string, HTMLCanvasElement>();
function fitting(tank: boolean, a: number, s: number, q: number) {
  const angle = Math.round((Math.atan2(s, a) * 128) / Math.PI);
  const key = Number(tank) + "/" + angle;
  const hit = fittings.get(key);
  if (hit) return hit;
  const r = (angle * Math.PI) / 128,
    C = Math.cos(r),
    S = Math.sin(r);
  const c = canvas(96, 108);
  for (let z = 0; z < (tank ? 20 : 16); z++) {
    c.setTransform(C, S * q, -S, C * q, 48, 65 - z * 1.092);
    c.drawImage(utility(tank ? "tank" : "plant", z), -30, -24);
  }
  return bounded(fittings, key, c.canvas, 96);
}
export function roofDetails(
  c: Pen,
  o: Obj,
  a: number,
  s: number,
  q: number,
  H: number,
  sky: Sky,
) {
  if (
    !["office", "shop", "mart", "tune", "dealer"].includes(o.type) ||
    tiled(o)
  )
    return;
  const id = address(o),
    tank = o.type === "shop" && id % 3 !== 0,
    office = o.type === "office";
  const x = o.w * (office ? -0.26 : 0.26),
    y = o.d * (office ? 0.18 : -0.03);
  const X = x * a - y * s,
    Y = (x * s + y * a) * q - H;

  c.save();
  c.translate(X, Y);
  c.save();
  c.transform(a, s * q, -s, a * q, 0, 0);
  c.fillStyle = "#13193377";
  c.fillRect(-2 + sky.dx * 1.4, -1.2, 4.7, 3.6);
  c.restore();
  c.drawImage(fitting(tank, a, s, q), -4, -65 / 12, 8, 9);
  if (office) {
    c.fillStyle = navy;
    c.fillRect(0.16, -5, 0.16, 3.8);
    c.fillStyle = "#b4c4d5";
    c.fillRect(0.18, -5, 0.07, 3.7);
    for (let i = 0; i < 3; i++) c.fillRect(-0.45, -4.55 + i * 0.36, 1.4, 0.09);
    const blink = (sky.hour * 60 + id) % 2 < 0.7;
    if (sky.night > 0.3 && blink) {
      c.fillStyle = "#ff4f503f";
      c.fillRect(-0.23, -5.56, 0.92, 1);
    }
    c.fillStyle = sky.night > 0.3 && blink ? "#ff665a" : "#ad635a";
    c.fillRect(0.1, -5.2, 0.29, 0.24);
  }
  c.restore();
}
