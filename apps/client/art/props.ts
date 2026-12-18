import { canvas, ink, bounded, type Pen } from "./base";
import { type Obj, rng, green, places } from "../../../packages/map-data";
const props = new Map<string, HTMLCanvasElement>();
const navy = "#121831",
  rim = "#8088a2",
  yellow = "#ffdd81",
  white = "#fff9de";
export function prop(
  c: Pen,
  o: Obj,
  angle: number,
  tick: number,
  feature?: { start: number; end: number },
) {
  const { type, n } = o,
    show = type === "board" && feature && n === 1 ? feature : undefined,
    key =
      type +
      n +
      (type === "signal"
        ? green(tick, true)
        : show
          ? show.start + "-" + show.end
          : "");
  if (type === "rail") {
    c.save();
    c.transform(Math.cos(angle), Math.sin(angle) * 0.81, 0, 1, 0, 0);
    c.fillStyle = navy;
    c.fillRect(-2, -0.84, 4.03, 0.14);
    c.fillRect(-2, -0.4, 4.03, 0.08);
    c.fillRect(-2, -0.86, 0.18, 0.96);
    c.fillStyle = "#acc0bb";
    c.fillRect(-2, -0.92, 4.03, 0.09);
    c.fillStyle = yellow;
    c.fillRect(-2, -0.99, 0.18, 0.16);
    c.restore();
    return;
  }
  if (!props.has(key)) {
    let g = canvas(164, 192),
      { box: b, line: l, label } = ink(g),
      r = rng(333 + n * 771);
    g.translate(82, 183);
    if (type === "market") {
      for (let x of [-59, 52]) b(x, -31, 4, 32, navy);
      b(-63, -22, 125, 17, "#c0794b");
      b(-62, -19, 122, 12, "#804758");
      for (let x = -57; x < 58; x += 6) {
        b(
          x,
          -23 - r() * 3,
          4,
          6,
          ["#ee694c", "#ffe29c", "#60d0a1"][Math.floor(r() * 3)],
        );
        b(x, -13, 4, 1, "#e69c57");
      }
      for (let i = 0; i < 16; i++) {
        let x = -64 + 8 * i;
        b(x, -42, 8, 12, i % 2 ? (n ? "#e75757" : "#1f9892") : white);
        b(x, -30, 8, 4, i % 2 ? (n ? "#b54451" : "#126370") : "#dfb28a");
        if (i % 4 === 0) {
          b(x, -31, 7, 12, "#e33742");
          b(x + 1, -29, 4, 7, "#ffab64");
        }
      }
      b(-35, -49, 70, 16, navy);
      label(n ? "海 鲜 烧 烤" : "星 港 夜 市", 0, -40, yellow);
    } else if (type === "board") {
      for (let x of [-48, 44]) b(x, -52, 6, 53, "#212740");
      b(-72, -89, 144, 61, navy);
      b(-70, -87, 140, 56, n ? "#2b526a" : "#7b345e");
      for (let i = 0; i < 15; i++) {
        b(-70, -87 + i * 4, 140, 1, "#ffcfab44");
        b(-69 + i * 9, -39 - r() * 6, 5, 8, "#222442");
      }
      label(
        show ? places[show.start].name : n ? "STAR FM" : "夜风  R7",
        0,
        -65,
        white,
        24,
      );
      label(
        show
          ? "FM 98.6 > " + places[show.end].name
          : n
            ? "98.6   /   星 港 电 台"
            : "STARPORT   RUN",
        0,
        -46,
        n ? "#54f2c5" : "#ffb870",
      );
      b(-68, -86, 136, 2, n ? "#25e7cb" : "#ff956b");
    } else if (type === "lamp" || type === "signal") {
      b(-4, -7, 9, 8, navy);
      b(-3, -9, 6, 8, "#49566d");
      b(-2, -55, 5, 50, navy);
      b(-2, -55, 1, 49, rim);
      for (let i = 0; i < 3; i++) b(-2, -11 - i * 4, 5, 2, yellow);
      if (type === "lamp") {
        b(-2, -57, 15, 3, navy);
        b(6, -59, 14, 6, navy);
        b(7, -57, 12, 4, yellow);
        b(8, -56, 10, 2, white);
        b(1, -58, 17, 1, rim);
      } else {
        b(-5, -52, 11, 23, navy);
        for (let i = 0; i < 3; i++)
          b(
            -2,
            -49 + i * 6,
            5,
            4,
            (green(tick, true) ? 2 : 0) === i
              ? ["#ff4959", "#fc4", "#38ffbc"][i]
              : "#313a50",
          );
      }
    } else if (type === "sign") {
      b(-3, -68, 7, 69, navy);
      b(-2, -69, 2, 66, rim);
      b(-17, -81, 35, 37, navy);
      b(-15, -79, 31, 32, "#fef9d4");
      b(-15, -77, 31, 4, "#08b9a8");
      b(-15, -73, 31, 2, "#fd4340");
      b(-15, -53, 31, 4, "#08b9a8");
      label(["24H", "CAR", "PIT"][n], 0, -62, "#233659", 18);
      b(-13, -42, 26, 16, navy);
      label("P  >", 0, -34, "#8efaf3");
    } else if (type === "vend") {
      b(-9, -26, 19, 27, navy);
      b(-8, -25, 16, 24, n % 2 ? "#e14952" : "#3267ad");
      b(-8, -30, 16, 5, rim);
      b(-7, -23, 14, 12, white);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++)
          b(-6 + i * 3, -22 + j * 6, 2, 4, i === j ? "#40bdb8" : "#ff724e");
      b(-6, -7, 9, 4, navy);
      b(5, -9, 2, 2, yellow);
    } else if (type === "tree" || type === "palm") {
      l(0, 0, -2, -44, navy, 6);
      l(-2, -1, -3, -45, "#935e50", 2);
      if (type === "palm") {
        for (let y = 4; y < 42; y += 4) {
          b(-3 - y / 24, -y, 5, 2, "#593949");
          b(-3 - y / 24, -y, 3, 1, "#ce8854");
        }
        // Individual leaflets grow from both edges of a bent midrib.
        for (let k = 0; k < 12; k++) {
          const a = k * 2.4 + n * 0.2,
            c = Math.cos(a),
            s = Math.sin(a),
            len = 23 + r() * 11;
          for (let j = 1; j < len; j++) {
            const f = j / len,
              x = -3 + j * c,
              y = -46 + j * s * 0.59 - Math.sin(f * 2.85) * 14 + f * f * 6;
            if (j % 2)
              for (const side of [-1, 1]) {
                const span = 1 + Math.sin(f * 3) * 5 * r() + 1;
                l(
                  x,
                  y,
                  x + 3 * c - s * side * span,
                  y + 4 + s * 2 + c * side * span * 0.6,
                  k % 3 ? "#0b4443" : "#0d323d",
                  2,
                );
                l(
                  x,
                  y - 1,
                  x + 2 * c - s * side * span,
                  y + 2 + s * 2 + c * side * span * 0.6,
                  ["#358263", "#196959", "#429867", "#126056"][k % 4],
                  2,
                );
              }
            b(x, y, 2, 2, k % 3 === 1 ? "#8aac62" : "#2d966c");
          }
        }
        for (let i = 0; i < 3; i++) {
          b(-6 + i * 3, -43 - (i % 2) * 3, 4, 5, navy);
          b(-6 + i * 3, -43 - (i % 2) * 3, 3, 3, "#cf8451");
        }
      } else {
        let pal =
          n % 6 === 3
            ? ["#452950", "#974770", "#db6486", "#ff93a0", "#ffb499"]
            : ["#0c263a", "#0d4544", "#176555", "#2b8960", "#6daf66"];
        for (let j = 0; j < 18; j++) {
          const x = 15 * Math.cos(j * 2.4) * Math.sqrt(1 - j / 19),
            y = -34 + 9 * Math.sin(j * 2.4) - j * 0.93;
          for (let i = 0; i < 60; i++) {
            let u = r() * 2 - 1,
              v = r() * 2 - 1;
            if (u * u + v * v > 1) continue;
            b(
              x + u * 10 - 3,
              y + v * 9 - 2,
              4 + r() * 4,
              3 + r() * 4,
              pal[
                Math.max(
                  0,
                  Math.min(4, Math.floor(1.2 + r() * 1.4 - v * 1.8 - u * 0.5)),
                )
              ],
            );
          }
        }
      }
    }
    bounded(props, key, g.canvas);
  }
  c.drawImage(props.get(key)!, -82 / 12, -183 / 12, 164 / 12, 16);
}
