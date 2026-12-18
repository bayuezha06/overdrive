import { test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../apps/server/store";
import { World } from "../apps/server/world";
import { places } from "../packages/map-data";
import { body } from "../packages/physics";
test("public time trial takes 15s plus countdown then records a server-only ghost", () => {
  const store = new Store(":memory:"),
    w = new World(store),
    out: any[] = [];
  let p = w.enter("", "单人车手", 2, (m) => out.push(m));
  Object.assign(p.car, body(places[3], 0));
  w.command(p, { kind: "join" });
  for (let i = 0; i < 899; i++) w.advance();
  assert.equal(p.race?.phase, "集合");
  w.advance();
  assert.equal(p.race?.phase, "发车");
  for (let i = 0; i < 180; i++) w.advance();
  assert.equal(p.race?.phase, "竞速");
  for (let t = 0; t < 1400 && p.race; t++) {
    w.command(p, { kind: "input", id: t + 1, value: 1 });
    w.advance();
  }
  assert.equal(p.user.stats.races, 1);
  const g = store.replay(p.id, "3-4");
  assert(g && g.frames.length >= 36);
  assert.equal(g.frames[0][0], 2400);
  w.races.seq = 0;
  w.races.make(w.tick, 3, [p], 0);
  w.advance();
  assert.deepEqual(out.find((o) => o.ghost).ghost, g);
});
test("nearby clients see the same traffic, police, weather and day cycle", () => {
  const w = new World(new Store(":memory:")),
    a: any[] = [],
    b: any[] = [];
  let p = w.enter("", "追云", 0, (m) => a.push(m)),
    q = w.enter("", "晚风", 2, (m) => b.push(m));
  const patrol = w.traffic.bots.find((o) => o.police)!;
  Object.assign(patrol, { x: 9, y: 11, siren: true });
  for (let t of [1, 7205, 18000, 43500, 68900]) {
    w.tick = t;
    w.sync();
    let l = a.at(-1).state,
      r = b.at(-1).state;
    assert.equal(l.hour, r.hour);
    assert.equal(l.rain, r.rain);
    assert.deepEqual(
      l.others.find((o: any) => o.id === patrol.id),
      r.others.find((o: any) => o.id === patrol.id),
    );
    assert(l.others.some((o: any) => o.name === q.user.name));
    assert(r.others.some((o: any) => o.name === p.user.name));
  }
});
