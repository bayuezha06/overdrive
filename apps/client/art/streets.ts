import { rng, type Obj } from "../../../packages/map-data";
import { ink, canvas, bounded, type Pen } from "./base";
import { pool, type Sky } from "./lighting";
const props = new Map<string, HTMLCanvasElement>();
const navy = "#101935",
  light = "#fee5b5",
  aqua = "#80f2da";
export const furniture = new Set([
  "planter",
  "bicycle",
  "bench",
  "pole",
  "lanterns",
  "banner",
  "bollard",
  "ramp",
  "streetfood",
  "crate",
  "parasol",
  "boat",
  "buoy",
]);
function build(type: string, n: number) {
  const g = canvas(148, 116),
    { box: b, line: l, label: t } = ink(g),
    rand = rng(n * 717 + 818);
  g.translate(74, 112);
  if (type === "boat") {
    const paint = ["#ce5941", "#367daa", "#c88c4a", "#3f9385", "#dc5a4d"][n];
    // A small moored fishing launch, with a cabin, nets, tyres and marker lamp.
    for (let i = 0; i < 13; i++) {
      b(-48 + i, -14 + i, 96 - i * 2, 1, navy);
      if (i < 10)
        b(
          -47 + i,
          -13 + i,
          92 - i * 2,
          1,
          i < 3 ? light : i < 7 ? paint : "#213651",
        );
    }
    b(-43, -17, 80, 4, navy);
    b(-40, -17, 76, 2, "#b5bfd2");
    for (let x of [-38, -32, -26, 18, 25]) {
      b(x, -23, 5, 6, "#a16b3f");
      b(x, -23, 5, 1, light);
    }
    b(-18, -35, 31, 18, navy);
    b(-17, -33, 29, 16, "#c2ddd8");
    for (let x = -16; x < 10; x += 7) {
      b(x, -31, 6, 8, "#142f51");
      b(x + 1, -30, 4, 3, "#ffca71");
      b(x, -31, 6, 1, "#75adad");
    }
    b(-20, -37, 36, 4, paint);
    b(-20, -37, 36, 1, light);
    b(-6, -54, 2, 18, navy);
    b(-11, -47, 14, 1, light);
    b(-7, -55, 4, 2, "#ff7262");
    l(-5, -49, 35, -18, "#536785", 1);
    for (let x of [-26, -9, 16]) {
      b(x, -14, 7, 8, navy);
      b(x + 2, -12, 3, 3, "#728199");
    }
  } else if (type === "buoy") {
    b(-8, -4, 16, 4, navy);
    b(-5, -8, 10, 5, "#bf5742");
    b(-2, -18, 4, 12, "#fae7be");
    b(-2, -12, 4, 4, "#ea6043");
    b(-4, -21, 8, 4, navy);
    b(-2, -21, 4, 3, "#ff795a");
  } else if (type === "planter") {
    b(-16, -10, 32, 10, navy);
    b(-15, -9, 30, 8, "#b07862");
    b(-16, -11, 32, 3, "#e8ad75");
    for (let i = 0; i < 40; i++) {
      const x = rand() * 31 - 16,
        y = rand() * 7 - 16;
      b(x, y, 3, 4, ["#1e5548", "#31966d", "#68bb7d"][i % 3]);
      if (i % 4 === 0)
        b(x, y - 2, 3, 2, ["#ffa2af", "#fff7bc", "#ff6e66"][i % 3]);
    }
  } else if (type === "bench") {
    for (let x of [-12, 10]) b(x, -13, 3, 14, navy);
    for (let j = 0; j < 4; j++) {
      b(-16, -16 + j * 3, 32, 3, "#623d37");
      b(-16, -16 + j * 3, 32, 1, "#e3a470");
    }
    b(-16, -7, 32, 3, "#a86543");
    b(-15, -7, 29, 1, "#ffbf75");
  } else if (type === "bicycle") {
    for (let x of [-8, 8]) {
      g.beginPath();
      g.arc(x, -5, 5, 0, 7);
      g.strokeStyle = navy;
      g.lineWidth = 2;
      g.stroke();
      b(x - 1, -6, 2, 2, "#eec579");
    }
    l(-8, -5, -3, -12, aqua, 2);
    l(-8, -5, 1, -5, aqua, 2);
    l(0, -5, 6, -12, aqua, 2);
    l(-4, -12, 6, -12, aqua, 1);
    l(-4, -14, 0, -5, aqua, 2);
    l(8, -5, 5, -16, "#ceeff0", 1);
    b(-6, -15, 5, 2, navy);
    b(3, -17, 5, 2, navy);
  } else if (type === "pole") {
    b(-3, -111, 6, 111, navy);
    b(-2, -110, 3, 105, "#686276");
    b(-2, -110, 1, 104, "#c3a99c");
    for (let y of [-101, -91]) {
      b(-11, y, 22, 3, navy);
      for (let x of [-10, -5, 4, 9]) {
        b(x, y - 4, 2, 5, navy);
        b(x - 1, y - 3, 4, 1, "#c0d5c8");
      }
    }
    b(2, -58, 9, 17, navy);
    b(3, -57, 7, 13, "#7a8097");
    b(4, -55, 2, 11, "#a8b0c0");
    for (let i = 0; i < 3; i++) b(-3, -11 - 4 * i, 6, 2, "#edd284");
  } else if (type === "banner") {
    b(-1, -48, 2, 49, navy);
    b(-7, -49, 15, 2, light);
    b(-8, -46, 16, 41, navy);
    b(-7, -45, 14, 39, n % 2 ? "#287e86" : "#ce4645");
    for (let i = 0; i < 3; i++)
      t(
        ["关东煮", "海鲜饭", "拉面屋", "冰汽水"][n % 4][i],
        0,
        -39 + i * 13,
        light,
      );
  } else if (type === "ramp") {
    b(-58, -35, 116, 36, navy);
    for (let i = 0; i < 6; i++) {
      b(-51 + i * 4, -32 + i * 2, 102 - i * 8, 3, "#455675");
      b(-48 + i * 4, -31 + i * 2, 95 - i * 8, 1, "#657596");
    }
    b(-49, -18, 98, 18, "#0a1021");
    b(-50, -38, 100, 4, "#48cec8");
    for (let x of [-50, 43]) {
      b(x, -30, 7, 30, "#b6976e");
      for (let i = 0; i < 4; i++) b(x, -6 - i * 7, 7, 4, navy);
    }
    b(-23, -45, 46, 16, navy);
    t("P  B1", 0, -37, aqua);
    for (let x of [-26, 19]) b(x, -11, 8, 2, light);
  } else if (type === "streetfood") {
    b(-13, -13, 26, 13, navy);
    b(-12, -12, 24, 9, "#b85d48");
    for (let x of [-11, 10]) b(x, -34, 2, 32, "#653c3b");
    b(-16, -35, 32, 6, "#d75052");
    b(-16, -36, 32, 2, "#ffc484");
    for (let x = -15; x < 15; x += 6) b(x, -34, 3, 6, light);
    b(-13, -17, 26, 4, "#feeabe");
    b(-8, -25, 10, 8, "#62687c");
    b(-7, -26, 8, 3, light);
    b(6, -27, 7, 9, "#ff6248");
    b(7, -25, 5, 6, "#ffcb72");
  } else if (type === "crate") {
    for (let j = 0; j < 3; j++) {
      let x = j === 0 ? -15 : j === 1 ? 0 : -7,
        y = j === 2 ? -23 : -12;
      b(x, y, 15, 12, navy);
      b(x + 1, y + 1, 13, 10, "#a26746");
      b(x + 1, y + 1, 13, 2, "#e7b974");
      l(x + 1, y + 10, x + 12, y + 3, "#e8aa68", 2);
      b(x + 4, y + 3, 4, 3, "#fff0ae");
    }
  } else if (type === "bollard") {
    b(-3, -4, 7, 5, navy);
    b(-2, -12, 5, 10, "#e48b39");
    b(-2, -10, 5, 3, light);
    b(-2, -13, 5, 2, "#ffc364");
  } else if (type === "parasol") {
    b(-2, -28, 4, 28, navy);
    b(-11, -9, 22, 5, "#d89060");
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.moveTo(0, -38);
      for (let j of [i, i + 1])
        g.lineTo(21 * Math.cos(j * 0.5236), -32 + 15 * Math.sin(j * 0.5236));
      g.closePath();
      g.fillStyle = i % 2 ? "#fff0bf" : "#eb6863";
      g.fill();
    }
    b(-2, -40, 4, 4, navy);
  }
  return g.canvas;
}
export function drawStreet(c: Pen, o: Obj, a: number, sky: Sky, t: number) {
  if (o.type === "lanterns") {
    for (let j = 0; j <= 75; j++) {
      let u = j / 75,
        x = (u - 0.5) * o.w * Math.cos(a),
        y =
          (u - 0.5) * o.w * Math.sin(a) * 0.81 -
          3.8 +
          Math.sin(u * Math.PI) * 0.83;
      c.fillStyle = "#1d2133";
      c.fillRect(x, y, 0.24, 0.1);
      if (j % 7 === 3) {
        c.fillRect(x - 0.15, y, 0.3, 0.19);
        c.fillStyle = j % 2 ? "#ffbc57" : "#f54141";
        c.fillRect(x - 0.22, y + 0.15, 0.46, 0.58);
        c.fillStyle = "#ffdf88";
        c.fillRect(x - 0.13, y + 0.24, 0.23, 0.35);
        pool(c, x, y + 0.41, 0.95, "#ff7d42", sky.night * 0.58, 1);
      }
    }
    return;
  }
  let key = o.type + o.n,
    img = props.get(key);
  if (!img) img = bounded(props, key, build(o.type, o.n));
  if (o.type === "boat" || o.type === "buoy") {
    const big = o.type === "boat",
      width = big ? 7.1 : 1.12;
    c.save();
    c.translate(0, Math.sin(t * 1.7 + o.x) * 0.088);
    const flick = 0.6 + 0.4 * Math.sin(t * 3 + o.x);
    for (let i = 0; i < 18; i++) {
      const k = Math.sin(t * 2 + i * 35 + o.n);
      c.fillStyle = i % 2 ? "#bae1ec5a" : "#39608da3";
      c.fillRect(k * width * 0.58, 0.12 + (i % 5) * 0.095, width * 0.23, 0.079);
      c.fillStyle = big ? "#f5b9516b" : "#ff645587";
      c.fillRect(
        k * 0.48 - 0.27,
        i * 0.215,
        0.16 + (0.4 * flick + (i % 4) * 0.12),
        0.087,
      );
    }
    pool(
      c,
      big ? -0.4 : 0,
      big ? -4.44 : -1.67,
      1.45,
      "#ff453c",
      sky.night * flick,
    );
    if (big) pool(c, -0.4, -2.16, 2.8, "#f9a558", 0.49 * sky.night);
    c.drawImage(img, -74 / 12, -112 / 12, 148 / 12, 116 / 12);
    c.restore();
    return;
  }
  c.drawImage(img, -74 / 12, -112 / 12, 148 / 12, 116 / 12);
  if (o.type === "streetfood") {
    for (let i = 0; i < 5; i++) {
      let phase = (t * 0.65 + i * 0.2) % 1;
      c.fillStyle = "rgba(255,228,195," + (0.57 - phase * 0.54) + ")";
      c.fillRect(
        -0.32 + 0.24 * Math.sin(phase * 7 + t),
        -2.3 - 1.78 * phase,
        0.12 + phase * 0.12,
        0.18,
      );
    }
    pool(c, 0.75, -1.8, 1.56, "#fe9247", 0.49);
  }
}
