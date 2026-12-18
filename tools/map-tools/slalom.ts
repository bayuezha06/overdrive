import { body, step, speed } from "../../packages/physics";
import { cars } from "../../packages/game-data";
import assert from "node:assert/strict";
// Fixed open-road steering trace. Count time until the rear changes sides,
// and check exit energy and stability across stock tyres and both road states.
const metrics = [];
for (const wet of [false, true])
  for (const [id, c] of cars.entries()) {
    const p = { ...body({ x: -342, y: 10 }, 0), vx: 29 };
    const lateral = () => p.vy * Math.cos(p.a) - p.vx * Math.sin(p.a);
    let hit = 0,
      maxSlip = 0;
    const drive = (keys: number) => {
      step(p, keys, c, wet);
      hit = Math.max(hit, p.hit);
      maxSlip = Math.max(
        maxSlip,
        Math.abs(
          Math.atan2(lateral(), p.vx * Math.cos(p.a) + p.vy * Math.sin(p.a)),
        ),
      );
    };
    for (let i = 0; i < 19; i++) drive(25);
    const swaps = [];
    for (const turn of [4, 8]) {
      let i = 0;
      while (i < 40 && lateral() * (turn === 4 ? 1 : -1) < 5) {
        drive(17 | turn);
        i++;
      }
      swaps.push(i);
    }
    const exit = speed(p);
    for (let i = 0; i < 25; i++) drive(i < 5 ? 5 : 1);
    const residual = Math.abs(lateral());
    metrics.push({
      wet,
      id,
      swaps: swaps.join("/"),
      exit: +exit.toFixed(2),
      residual: +residual.toFixed(2),
      maxSlip: +maxSlip.toFixed(2),
      hit,
    });
  }
console.table(metrics);
console.log(
  "mean switch ticks",
  metrics.reduce(
    (sum, m) =>
      sum +
      m.swaps
        .split("/")
        .map(Number)
        .reduce((a, b) => a + b),
    0,
  ) / 24,
  "mean exit m/s",
  metrics.reduce((sum, m) => sum + m.exit, 0) / 12,
);
assert(
  metrics.every(
    (m) =>
      m.hit === 0 &&
      m.residual < 1.5 &&
      m.maxSlip < 0.8 &&
      !m.swaps.includes("40"),
  ),
);
