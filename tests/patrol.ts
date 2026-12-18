// Reproducible sustained observation run. Start the car once on the western
// boulevard, then use only control messages. Leave police and traffic untouched.
import { World } from "../apps/server/world";
import { Store } from "../apps/server/store";
import { body, speed, wrap } from "../packages/physics";
import assert from "node:assert/strict";
function run(x0: number, pace: number) {
  const w = new World(new Store(":memory:"));
  const p = w.enter("", "灯塔试驾", 2, () => {});
  const c = p.car;
  Object.assign(c, body({ x: x0, y: 16.4 }, 0));
  const stages = new Set<number>();
  let t = 0,
    boxed = 0,
    wasWanted = false,
    last = "";
  for (; t < 60 * 165; t++) {
    const error = wrap(
      Math.atan2(16.4 - c.y, Math.max(7, c.vx * 0.7)) - c.a - c.steer * 0.14,
    );
    const target = !wasWanted ? 53 : p.heat === 5 ? 0 : pace;
    const v = speed(c);
    const k =
      (error < -0.05 ? 4 : error > 0.05 ? 8 : 0) |
      (target === 0
        ? c.vx > 1
          ? 2
          : 16
        : v < target
          ? 1
          : v > target + 1.3
            ? 2
            : 0);
    w.command(p, { kind: "input", id: t + 1, value: k });
    w.advance();
    if (p.heat) wasWanted = true;
    stages.add(p.heat);
    if (p.boxed) boxed++;
    const label = p.law + p.heat;
    if (label !== last) {
      last = label;
      if (process.env.DETAIL)
        console.log(
          t / 60,
          label,
          "x",
          c.x.toFixed(1),
          "v",
          Math.round(speed(c) * 3.6),
          "km/h",
        );
    }
    if (wasWanted && !p.law) break;
  }
  console.log({
    x0,
    pace,
    seconds: t / 60,
    boxedTicks: boxed,
    tiers: [...stages],
    stats: p.user.stats,
  });
  return { boxed, stages, stats: p.user.stats };
}
const clear = run(-691, 7.8),
  chase = run(-195, 5.3);
assert.equal(clear.stats.escaped, 1);
assert.deepEqual([...chase.stages], [0, 1, 2, 3, 4, 5]);
assert.equal(chase.stats.busted, 1);
assert(chase.boxed > 0);
