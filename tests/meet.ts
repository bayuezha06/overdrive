import { type State } from "../packages/protocol";
import { wrap } from "../packages/physics";
import { dist, places, clamp } from "../packages/map-data";
export function approach(s: State, i: number) {
  let { x, y, vx, vy, a, steer } = s.me;
  const v = Math.hypot(vx, vy);
  if (s.race?.phase === "发车" || s.race?.phase === "竞速") return 1;
  const target = [
    { x: 21, y: 13 },
    { x: 26, y: 11 },
    { x: 30, y: 9 },
    { x: 18, y: 17 },
    { x: 26, y: 17 },
    { x: 20, y: 7 },
    { x: 15, y: 12 },
    { x: 31, y: 15 },
  ][i];
  const d = dist(s.me, target);
  if (s.race && dist(s.me, places[3]) < 17) return v > 1.7 ? 2 : 0;
  if (s.tick < [20, 5, 0, 0, 39, 107, 78, 74][i]) return 0;
  const heading =
    y < 3.5 && x < 1 ? 0.84 : Math.atan2(target.y - y, target.x - x);
  const da = wrap(heading - a - steer * 0.18);
  const desired = clamp(Math.sqrt(d * 13), 4, 16);
  const steering = da < -0.085 ? 4 : da > 0.085 ? 8 : 0;
  return (v < desired ? 1 : v > desired + 1 ? 2 : 0) | steering;
}
