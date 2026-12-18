import { type Actor } from "./index";
import { clamp, dist } from "../map-data";
import { wrap } from "../physics";

// Server ticks are the source of time. Render behind the newest packet by
// approximately one snapshot plus a jitter margin. Never run the clock backwards.
export class Timeline {
  private frames: { tick: number; poses: Map<string, Actor> }[] = [];
  private cursor = 0;
  private arrival = 0;
  private sampled = 0;
  jitter = 0;
  delay = 3;
  live = new Map<string, Actor>();
  reset() {
    this.frames.length = 0;
    this.live.clear();
    this.jitter = 0;
    this.delay = 3;
  }
  push(tick: number, actors: Actor[], now: number) {
    const last = this.frames.at(-1);
    if (last && tick <= last.tick) return;
    if (last && tick - last.tick <= 18 && now - this.arrival < 450) {
      const error = Math.abs((now - this.arrival) * 0.06 - (tick - last.tick));
      this.jitter += (Math.min(9, error) - this.jitter) * 0.15;
      this.delay = clamp(3.25 + this.jitter * 1.6, 3.25, 8);
    } else {
      this.reset();
      this.cursor = tick - this.delay;
      this.sampled = now;
    }
    const poses = new Map<string, Actor>();
    for (const a of actors) {
      poses.set(a.id, { ...a });
      if (!this.live.has(a.id)) this.live.set(a.id, { ...a });
    }
    for (const id of this.live.keys()) if (!poses.has(id)) this.live.delete(id);
    this.frames.push({ tick, poses });
    this.arrival = now;
    if (this.frames.length > 8) this.frames.shift();
  }
  sample(now: number) {
    const newest = this.frames.at(-1);
    if (!newest) return;
    const dt = clamp((now - this.sampled) * 0.06, 0, 6);
    this.sampled = now;
    const expected =
      newest.tick -
      this.delay +
      Math.min((now - this.arrival) * 0.06, this.delay + 2);
    this.cursor = clamp(
      this.cursor +
        dt * clamp(1 + 0.1 * (expected - this.cursor - dt), 0.75, 1.25),
      newest.tick - 10,
      newest.tick + 2,
    );
    while (this.frames.length > 1 && this.frames[1].tick <= this.cursor)
      this.frames.shift();
    const a = this.frames[0],
      b = this.frames[1] || a;
    const f = a === b ? 0 : clamp((this.cursor - a.tick) / (b.tick - a.tick));
    const over = clamp(this.cursor - newest.tick, 0, 2) / 60;
    for (const [id, o] of this.live) {
      const u = a.poses.get(id),
        v = b.poses.get(id);
      if (!u || !v) continue;
      if (
        u.car !== v.car ||
        dist(u, v) > Math.max(6, (b.tick - a.tick) * 1.65)
      ) {
        Object.assign(o, u);
        continue;
      }
      Object.assign(o, f < 0.5 ? u : v);
      o.x = u.x + (v.x - u.x) * f + v.vx * over;
      o.y = u.y + (v.y - u.y) * f + v.vy * over;
      o.a = u.a + wrap(v.a - u.a) * f;
      o.steer = u.steer + (v.steer - u.steer) * f;
    }
    return this.live;
  }
}
