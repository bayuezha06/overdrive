import { type Actor, type State } from "./index";
import { body } from "../physics";
type Row = [number, number, number, number, number, number, number?, number?];
type Def = [number, string, string, number, number[], boolean];
type Packet = {
  base: Omit<State, "others">;
  full: boolean;
  defs: Def[];
  gone: number[];
  rows: Row[];
};
// One history per ordered WebSocket. Keep self exact for reconciliation.
export class Encoder {
  n = 0;
  history = new Map<string, { slot: number; look: string; row: Row }>();
  pack(state: State): Packet {
    const { others, ...base } = state;
    const full = state.tick % 90 === 0 || this.n === 0,
      defs: Def[] = [],
      gone: number[] = [],
      rows: Row[] = [];
    if (full) {
      this.history.clear();
      this.n = 0;
    }
    const ids = new Set(others.map((o) => o.id));
    for (const [id, v] of this.history)
      if (!ids.has(id)) {
        gone.push(v.slot);
        this.history.delete(id);
      }
    for (const o of others) {
      const last = this.history.get(o.id);
      const look = o.car + "-" + o.m.join(""),
        slot = last?.slot ?? ++this.n;
      if (last?.look !== look)
        defs.push([slot, o.id, o.name, o.car, o.m, !!o.police]);
      const row: Row = [
        slot,
        Math.round(o.x * 100),
        Math.round(o.y * 100),
        Math.round(o.a * 1000),
        o.keys | (o.siren ? 2048 : 0) | (o.hazard ? 4096 : 0),
        Math.round((o.vx * Math.cos(o.a) + o.vy * Math.sin(o.a)) * 10),
        Math.round((-o.vx * Math.sin(o.a) + o.vy * Math.cos(o.a)) * 10),
        Math.round(o.steer * 20),
      ];
      if (!last || row.some((v, i) => last.row[i] !== v) || last.look !== look)
        rows.push(row);
      this.history.set(o.id, { slot, look, row });
    }
    return { base, full, defs, gone, rows };
  }
}
export class Decoder {
  actors = new Map<number, Actor>();
  unpack({ base, full, defs, gone, rows }: Packet): State {
    if (full) this.actors.clear();
    for (const slot of gone) this.actors.delete(slot);
    for (const [slot, id, name, car, m, police] of defs)
      this.actors.set(slot, { ...body(), id, name, car, m, police, keys: 0 });
    for (const [slot, x, y, yaw, flags, v, side = 0, steer = 0] of rows) {
      const o = this.actors.get(slot)!;
      o.x = x / 100;
      o.y = y / 100;
      o.a = yaw / 1000;
      o.vx = (v * Math.cos(o.a) - side * Math.sin(o.a)) / 10;
      o.vy = (v * Math.sin(o.a) + side * Math.cos(o.a)) / 10;
      o.steer = steer / 20;
      o.slip = Math.abs(side) / 10;
      o.keys = flags & 2047;
      o.siren = !!(flags & 2048);
      o.hazard = !!(flags & 4096);
    }
    return { ...base, others: [...this.actors.values()] };
  }
}
