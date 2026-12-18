import {
  objects,
  roads,
  terrain,
  dist,
  water,
  clamp,
  places,
  graph,
  key,
  type XY,
} from "../../packages/map-data";
import { corner } from "../../apps/server/lanes";
import { Traffic } from "../../apps/server/traffic";
import { wrap } from "../../packages/physics";

const report = new Map<string, object>();
const sample = (p: XY, kind: string, r = 1.02) => {
  if (water(p.x, p.y)) report.set(kind + " water", p);
  for (const o of terrain.at(p)) {
    const x = clamp(p.x, o.x - o.w / 2, o.x + o.w / 2),
      y = clamp(p.y, o.y - o.d / 2, o.y + o.d / 2);
    if (Math.hypot(x - p.x, y - p.y) < r)
      report.set(kind + " " + o.type + " " + o.x + " " + o.y, p);
  }
};
// Avoid hiding interpenetrating solid props behind otherwise valid lane samples.
const seen = new Set();
for (const o of objects) {
  seen.add(o);
  for (const a of terrain.at(o)) {
    if (
      !seen.has(a) &&
      Math.abs(a.x - o.x) < (a.w + o.w) * 0.5 - 0.01 &&
      Math.abs(a.y - o.y) < (a.d + o.d) * 0.5 - 0.01
    )
      report.set(o.type + " × " + a.type + " " + o.x + "," + o.y, o);
  }
}
let count = 0,
  turns = 0,
  sections = 0;
for (const r of roads) {
  for (const side of [-1, 1]) {
    const offset = side * Math.min(1.94, r.w * 0.22);
    for (let i = 0; i <= r.len; i += 0.5) {
      sample(
        {
          x: r.a.x + r.dx * i - r.dy * offset,
          y: r.a.y + r.dy * i + r.dx * offset,
        },
        "lane",
      );
      count++;
    }
    const a = side === 1 ? r.a : r.b,
      b = side === 1 ? r.b : r.a;
    for (const c of graph.get(key(b))!) {
      if (dist(a, c) < 0.1) continue;
      for (let s = -6; s <= 6; s += 0.25) sample(corner(a, b, c, s), "turn");
      turns++;
    }
  }
}
for (const start of places.slice(3, 8))
  for (const dir of [-1, 1])
    for (let i = 0; i < 8; i++) {
      for (const end of [-1.4, 0, 1.4])
        sample(
          {
            x: start.x - Math.floor(i / 2) * 5.5 * dir + end,
            y: start.y + (i % 2 ? 2 : -2),
          },
          "grid",
        );
      sections++;
    }
console.log(
  { count, turns, sections, obstacles: report.size },
  Array.from(report.keys()).slice(0, 10),
);
const traffic = new Traffic();
let wait = 0,
  jump = 0,
  delta = 0,
  idle = 0,
  overlap = 0;
const blocked = new Set<string>();
const start = performance.now();
for (let t = 1; t <= 60 * 120; t++) {
  const last = traffic.bots.map(({ x, y, a }) => ({ x, y, a }));
  traffic.step(t, []);
  traffic.bots.forEach((v, i) => {
    wait = Math.max(wait, v.wait);
    if (v.wait === 1200) {
      blocked.add(v.id);
      console.log("queue", v.id, v.a0, v.b0, v.next, v.u);
    }
    jump = Math.max(jump, dist(last[i], v));
    delta = Math.max(delta, Math.abs(wrap(v.a - last[i].a)));
    if (t % 60 === 0) {
      if (v.wait > 60) idle++;
      for (let j = i + 1; j < traffic.bots.length; j++)
        if (dist(v, traffic.bots[j]) < 1.9) {
          overlap++;
          if (overlap < 3)
            console.log(
              "pair",
              t,
              v.id,
              traffic.bots[j].id,
              v.x,
              v.y,
              v.u,
              v.b0,
              traffic.bots[j].b0,
            );
        }
    }
  });
}
console.log({
  seconds: 120,
  npcs: traffic.bots.length,
  wait,
  jump,
  delta,
  idle,
  blocked: [...blocked],
  overlap,
  ms: Math.round(performance.now() - start),
});
if (report.size || !isFinite(jump) || blocked.size || overlap || jump > 0.48)
  process.exitCode = 1;
