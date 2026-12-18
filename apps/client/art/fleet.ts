import type { Actor } from "../../../packages/protocol";
import { wrap } from "../../../packages/physics";
import { sprite, vehicle } from "./stack";
import { project, type Pose } from "./volume";

type Frame = {
  img: HTMLCanvasElement;
  angle: number;
  paint: string;
  stamp: number;
  state: number;
};
// Body placement, lights and shadows always run at display rate. Only the
// offscreen accumulation of the 28 slices shares the remote-car CPU budget.
export class Fleet {
  private frames = new Map<string, Frame>();
  private priority = new Set<string>();
  private tick = 0;
  begin(list: Actor[], me: Actor, yaw: number, low: boolean) {
    this.tick++;
    this.priority.clear();
    const debts = [];
    for (const o of list) {
      if (o === me || o.car >= 6 || o.id === "park") continue;
      const f = this.frames.get(o.id);
      if (!f) continue;
      const delta = Math.abs(wrap(o.a + yaw - f.angle));
      const age = this.tick - f.stamp;
      if (
        delta < 0.011 &&
        (age < 4 || (age < 18 && o.vx * o.vx + o.vy * o.vy < 0.16))
      )
        continue;
      const weight = Math.hypot(o.x - me.x, o.y - me.y) < 15 ? 1.3 : 1;
      debts.push({ id: o.id, priority: delta * weight + age * 0.005 });
    }
    debts.sort((a, b) => b.priority - a.priority);
    // Reserve time for headlight occlusion and nameplates in dense traffic.
    const budget = low ? 2 : list.length >= 12 ? 3 : 4;
    for (let i = 0; i < Math.min(debts.length, budget); i++)
      this.priority.add(debts[i].id);
    if (this.tick % 30 === 0)
      for (const [id, f] of this.frames)
        if (this.tick - f.stamp > 30) this.frames.delete(id);
  }
  draw(o: Actor, me: Actor, angle: number, pose: Pose) {
    if (o === me || o.car >= 6 || o.id === "park")
      return sprite(o.car, o.m, angle, pose);
    const f = this.frames.get(o.id),
      paint = o.car + "-" + o.m.slice(0, 5).join(),
      idx = Math.round((angle * 128) / Math.PI),
      theta = (idx * Math.PI) / 128,
      state =
        (((pose.wheel * 5 + pose.steer) * 5 + pose.roll) * 3 +
          (pose.pitch ?? 0)) *
          12 +
        pose.lit;
    if (
      f &&
      f.paint === paint &&
      Math.abs(wrap(angle - f.angle)) <
        (Math.hypot(o.x - me.x, o.y - me.y) > 16 ? 0.122 : 0.087) &&
      !this.priority.has(o.id)
    )
      return f.img;
    if (f && f.paint === paint && f.angle === theta && f.state === state) {
      f.stamp = this.tick;
      return f.img;
    }
    // Each remote owns one reusable drawing surface. Never draw into the
    // angle cache used by the local vehicle, showroom or other actors.
    const img = project(vehicle(o.car, o.m), o.car, o.m, theta, pose, f?.img);
    this.frames.set(o.id, {
      img,
      angle: theta,
      paint,
      state,
      stamp: this.tick,
    });
    return img;
  }
}
