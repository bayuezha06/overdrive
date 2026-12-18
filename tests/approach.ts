import { World } from "../apps/server/world";
import { Store } from "../apps/server/store";
import { approach } from "./meet";
import { dist, places } from "../packages/map-data";
const w = new World(new Store(":memory:"));
const drivers = Array.from({ length: 8 }, (_, i) =>
  w.enter("", "到场" + i, [2, 2, 2, 5, 2, 0, 0, 5][i], () => {}),
);
for (let i = 1; i <= 2400; i++) {
  w.advance();
  if (i % 3 === 0)
    for (const [j, p] of drivers.entries()) {
      if (!p.race && !p.user.stats.races && dist(p.car, places[3]) < 10.8)
        w.command(p, { kind: "join" });
      const value = p.user.stats.races
        ? 0
        : approach({ me: p.car, race: p.race, tick: i } as any, j);
      w.command(p, { kind: "input", id: i, value });
    }
  if ([900, 1800, 2400].includes(i))
    console.log(
      i,
      drivers
        .map((p) =>
          p.user.stats.races
            ? "finished"
            : [
                +p.car.x.toFixed(1),
                +p.car.y.toFixed(1),
                p.race?.phase || "-",
              ].join("/"),
        )
        .join(" "),
    );
}
