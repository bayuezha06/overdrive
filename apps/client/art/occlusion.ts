import { cars } from "../../../packages/game-data";
import type { Actor } from "../../../packages/protocol";
import type { Obj } from "../../../packages/map-data";

export type Bounce = { x: number; y: number; power: number; color: string };
export const lamps = ["#fff2c8", "#92e5ff", "#ffbe64"];
export const lengthOf = (id: number) =>
  cars[id]?.len ?? (id === 8 ? 7.08 : id === 7 ? 4.7 : 4.23);

// Ray vs oriented footprint. The first energy peak lands on the nearest surface.
export function intersection(
  x: number,
  y: number,
  dx: number,
  dy: number,
  w: number,
  d: number,
) {
  const rx = 1 / (dx || 1e-9),
    ry = 1 / (dy || 1e-9);
  const u = x * rx,
    v = y * ry,
    p = Math.abs(w * rx),
    q = Math.abs(d * ry);
  const enter = Math.max(0, u - p, v - q);
  return enter <= Math.min(u + p, v + q) ? enter : Infinity;
}
export function reach(
  o: Actor,
  side: number,
  blocks: Obj[],
  traffic: Actor[],
  light: Map<Obj, Bounce[]>,
  power: number,
) {
  const ca = Math.cos(o.a),
    sa = Math.sin(o.a),
    nose = lengthOf(o.car) / 2 - 0.14;
  const x = o.x + nose * ca - 0.64 * side * sa,
    y = o.y + nose * sa + 0.64 * side * ca;
  const dx = Math.cos(o.a + side * 0.068),
    dy = Math.sin(o.a + side * 0.068);
  let cut = o.keys & 64 ? 14 : 9.6,
    wall: Obj | undefined;
  for (const v of traffic) {
    if (v === o || v.id === "ghost") continue;
    const u = v.x - x,
      k = v.y - y;
    if (Math.abs(u) > cut + 4 || Math.abs(k) > cut + 4 || u * dx + k * dy < 0)
      continue;
    const c = Math.cos(v.a),
      s = Math.sin(v.a);
    cut = Math.min(
      cut,
      intersection(
        u * c + k * s,
        k * c - u * s,
        dx * c + dy * s,
        dy * c - dx * s,
        lengthOf(v.car) / 2,
        (cars[v.car]?.width ?? 2) / 2,
      ),
    );
  }
  for (const b of blocks) {
    const u = b.x - x,
      v = b.y - y;
    if (Math.abs(u) > cut + b.w / 2 || Math.abs(v) > cut + b.d / 2) continue;
    const hit = intersection(u, v, dx, dy, b.w * 0.5, b.d * 0.5);
    if (hit < cut) {
      cut = hit;
      wall = b;
    }
  }
  if (wall) {
    const list = light.get(wall) ?? [];
    if (list.length < 6)
      list.push({
        x: x + dx * cut - wall.x,
        y: y + dy * cut - wall.y,
        color: lamps[o.m[4]],
        power: power * (1 - cut / 15),
      });
    light.set(wall, list);
  }
  return Math.max(0.04, cut);
}
