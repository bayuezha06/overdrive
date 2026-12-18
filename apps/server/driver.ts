import {
  type Profile,
  type Actor,
  type RaceView,
} from "../../packages/protocol";
import { spawn, places, dist } from "../../packages/map-data";
import { cars, order, setup, spec, paints } from "../../packages/game-data";
import { body, speed } from "../../packages/physics";
import { type Store } from "./store";
export type Send = (m: object) => void;
export class Driver {
  car: Actor;
  keys = 0;
  ack = 0;
  inputAt = 0;
  offline = 0;
  invite?: { from: Driver; until: number };
  cool = 0;
  blink = 0;
  chatAt = 0;
  trace: number[][] = [];
  race?: RaceView;
  raceId = 0;
  meters = 0;
  peak = 0;
  lapPos = 0;
  resetAt = 0;
  safe = { ...spawn };
  law = "";
  heat = 0;
  danger = 0;
  control = 0;
  boxed = false;
  search = 0;
  give = 0;
  elapsed = 0;
  lastSeen = 0;
  sight = { x: spawn.x as number, y: spawn.y as number, vx: 0, vy: 0 };
  warn = 0;
  grace = 0;
  crashAt = 0;
  constructor(
    public id: string,
    public user: Profile,
    public store: Store,
    public send: Send,
  ) {
    this.car = {
      id,
      name: user.name,
      ...body(),
      car: user.car,
      m: user.garage[user.car],
      keys: 0,
    };
  }
  get config() {
    return spec(this.car.car, this.car.m);
  }
  notify(notice: string) {
    this.send({ notice });
  }
  save() {
    this.store.save(this.id, this.user);
    this.send({ user: this.user });
  }
  stop(i: number) {
    return (
      dist(this.car, places[i]) < 10 &&
      speed(this.car) < 2 &&
      !this.race &&
      !this.law
    );
  }
  trade(kind: string, id: number, value: number) {
    const u = this.user,
      c = this.car;
    if (!Number.isInteger(id) || !Number.isInteger(value)) return;
    let price = 0;
    if (
      kind === "buy" &&
      this.stop(1) &&
      cars[id] &&
      !u.garage[id] &&
      paints[value]
    ) {
      price = cars[id].price;
      if (price > u.cash) return this.notify("余额不足");
      u.garage[id] = setup(value);
      u.car = id;
    } else if (
      kind === "equip" &&
      (this.stop(0) || this.stop(1)) &&
      u.garage[id]
    ) {
      u.car = id;
    } else if (
      (kind === "tune" || (kind === "kit" && value === c.car)) &&
      this.stop(2)
    ) {
      const quote = order(c.m, u.inventory?.[u.car], id, value, kind === "kit");
      if (!quote?.changed) return this.notify("请选择不同的配件");
      price = quote.cost;
      if (price > u.cash) return this.notify("余额不足");
      (u.inventory ??= {})[u.car] = quote.inventory;
      u.garage[u.car] = quote.next;
    } else return this.notify("请在对应店铺前停车，或检查已购项目");
    u.cash -= price;
    c.car = u.car;
    c.m = u.garage[u.car];
    this.save();
    this.send({
      notice:
        "已保存  " + cars[c.car].name + (price ? "  −" + price + " CR" : ""),
      sound: "buy",
    });
  }
}
