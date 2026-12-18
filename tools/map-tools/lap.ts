import { roads, dist } from "../../packages/map-data";
import { body, speed, step, wrap } from "../../packages/physics";
import { cars } from "../../packages/game-data";
// Closed-loop control experiment on the perimeter. No traffic, boost, rain or races.
const ring = roads
  .filter((r) => r.a.y === 12 && r.b.y === 12)
  .concat(
    roads
      .filter(
        (r) =>
          r.w === 14 &&
          !(r.a.y === -408 && r.b.y === -408) &&
          !(r.a.y === -408 && r.b.y === -406) &&
          !(r.a.y === -406 && r.b.y === -406),
      )
      .reverse()
      .map((r) => ({ ...r, a: r.b, b: r.a })),
  );
const p = body(ring[0].a, 0);
let i = 0,
  t = 0,
  meters = 0,
  contacts = 0;
for (; t < 24000 && i < ring.length; t++) {
  const target = ring[i].b;
  let d = dist(p, target),
    v = speed(p);
  if (d < Math.max(5, v * 0.32)) {
    i++;
    continue;
  }
  let desired = Math.atan2(target.y - p.y, target.x - p.x),
    a = wrap(desired - p.a);
  let next = ring[(i + 1) % ring.length];
  let corner = Math.abs(
    wrap(Math.atan2(next.b.y - next.a.y, next.b.x - next.a.x) - desired),
  );
  let limit = Math.min(
    46,
    Math.sqrt((corner > 0.16 ? 12 : 46) ** 2 + Math.max(0, d - 10) * 21),
  );
  if (Math.abs(a) > 0.4) limit = 13;
  let keys =
    (a > 0.06 ? 8 : a < -0.06 ? 4 : 0) |
    (v < limit ? 1 : v > limit + 2 ? 2 : 0);
  step(p, keys, cars[1], false);
  if (p.hit > 4) contacts++;
  meters += v / 60;
}
console.log({
  seconds: t / 60,
  meters: Math.round(meters),
  segments: i,
  total: ring.length,
  contactFrames: contacts,
  end: [p.x, p.y],
  next: ring[i]?.b,
});
