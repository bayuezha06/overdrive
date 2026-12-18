import { type Actor } from "../../../packages/protocol";
import { cars } from "../../../packages/game-data";
import { speed } from "../../../packages/physics";
import { dist, clamp } from "../../../packages/map-data";
import type { Pen } from "./base";

enum Kind {
  Rubber,
  Mist,
  Spark,
  Exhaust,
  Wake,
  Spray,
}
const life = [5, 0.55, 0.32, 0.155, 0.77, 0.32];
const palette = [
  "#070b19",
  "#d8deef",
  "#ffb85b",
  "#67eaff",
  "#a2dcf2",
  "#c3edff",
];
type Trace = {
  x: number;
  y: number;
  a: number;
  born: number;
  size: number;
  kind: Kind;
};
export class Trails {
  private pool: Trace[] = Array.from({ length: 540 }, () => ({
    x: 0,
    y: 0,
    a: 0,
    born: -99,
    size: 1,
    kind: 0,
  }));
  private cursor = 0;
  private samples = new Map<
    string,
    { x: number; y: number; a: number; t: number }
  >();
  private impact = -1;
  private add(
    x: number,
    y: number,
    a: number,
    kind: Kind,
    born: number,
    size = 1,
  ) {
    const tr = this.pool[this.cursor];
    tr.x = x;
    tr.y = y;
    tr.a = a;
    tr.kind = kind;
    tr.born = born;
    tr.size = size;
    this.cursor = (this.cursor + 1) % this.pool.length;
  }
  draw(
    c: Pen,
    local: Actor,
    actors: Actor[],
    wet: boolean,
    now: number,
    low: boolean,
  ) {
    for (const v of actors) {
      if (
        v.id === "park" ||
        v.id === "ghost" ||
        (v !== local && (low || dist(v, local) > 47))
      )
        continue;
      const vel = speed(v),
        drifting = vel > 5 && (v.slip > 3 || (v.keys & 16) !== 0);
      const fx = drifting || (wet && vel > 9),
        boost = vel > 3 && (v.keys & 33) === 33 && v.tank > 0.01;
      let last = this.samples.get(v.id);
      if (!fx && !boost) {
        this.samples.delete(v.id);
        continue;
      }
      if (!last) {
        last = { x: v.x, y: v.y, a: v.a, t: now };
        this.samples.set(v.id, last);
        continue;
      }
      if (now - last.t < (v === local ? 0.015 : 0.038)) continue;
      const gap = dist(v, last),
        valid = gap < 6 && now - last.t < 0.19;
      const data = cars[v.car] || cars[1],
        axle = data.len * 0.31;
      if (valid && gap > 0.055 && fx)
        for (const side of [-1, 1]) {
          const w = side * data.width * 0.38;
          const x = v.x - axle * Math.cos(v.a) - w * Math.sin(v.a);
          const y = v.y - axle * Math.sin(v.a) + w * Math.cos(v.a);
          const dx =
            last.x - axle * Math.cos(last.a) - w * Math.sin(last.a) - x;
          const dy =
            last.y - axle * Math.sin(last.a) + w * Math.cos(last.a) - y;
          const angle = Math.atan2(dy, dx);
          this.add(
            x,
            y,
            angle,
            wet ? Kind.Wake : Kind.Rubber,
            now,
            Math.hypot(dx, dy) + 0.07,
          );
          if (!low) {
            const spread = side * (0.28 + Math.sin(now * 33) * 0.18);
            this.add(
              x,
              y,
              angle - spread,
              wet ? Kind.Spray : Kind.Mist,
              now,
              drifting ? 1.5 : 0.8,
            );
          }
        }
      if (boost)
        this.add(
          v.x - data.len * 0.5 * Math.cos(v.a),
          v.y - data.len * 0.5 * Math.sin(v.a),
          v.a + Math.PI,
          Kind.Exhaust,
          now,
        );
      last.x = v.x;
      last.y = v.y;
      last.a = v.a;
      last.t = now;
    }
    if (this.samples.size > 40)
      for (const k of this.samples.keys())
        if (!actors.some((o) => o.id === k)) this.samples.delete(k);
    if (local.hit > 4 && now - this.impact > 0.25) {
      this.impact = now;
      for (let i = 0; i < 15; i++)
        this.add(local.x, local.y, i * 2.4, Kind.Spark, now, 0.85 + i * 0.14);
    }
    for (const f of this.pool) {
      const age = (now - f.born) / life[f.kind];
      if (age >= 1 || age < 0) continue;
      const opacity =
        (1 - age) *
        (f.kind === Kind.Wake ? 0.28 : f.kind === Kind.Mist ? 0.4 : 0.68);
      c.save();
      c.translate(f.x, f.y);
      c.rotate(f.a);
      c.globalAlpha = clamp(opacity);
      c.fillStyle = palette[f.kind];
      if (f.kind === Kind.Rubber || f.kind === Kind.Wake) {
        const h = f.kind === Kind.Wake ? 0.09 + age * 0.24 : 0.16;
        c.fillRect(0, -h * 0.5, f.size, h);
      } else if (f.kind === Kind.Spray) {
        for (let i = 0; i < 4; i++)
          c.fillRect(
            age * f.size * (0.54 + i * 0.38),
            (0.22 * i - 0.33) * age,
            0.09 + i * 0.042,
            0.074,
          );
      } else if (f.kind === Kind.Mist) {
        const w = 0.19 + age * f.size;
        c.fillRect(age * 0.87, -w * 0.5, w, w);
        c.fillRect(age * 0.87 - w * 0.28, -w * 0.29, w * 1.58, w * 0.55);
      } else if (f.kind === Kind.Spark)
        c.fillRect(f.size * (1 - (1 - age) ** 2), 0, 0.32, 0.13);
      else {
        c.fillRect(age * 0.7, -0.16, 0.52, 0.32);
        c.fillStyle = "#fff59f";
        c.fillRect(age * 0.7, -0.07, 0.28, 0.14);
      }
      c.restore();
    }
  }
}
