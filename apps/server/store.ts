import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { type Profile, type Ghost } from "../../packages/protocol";
import { defaults, setup, type Settings } from "../../packages/game-data";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export function cleanSettings(input: Settings) {
  const out = defaults();
  if (!input || typeof input !== "object") return out;
  for (const k of ["invite", "ghost", "low", "nav", "follow", "boost"] as const)
    if (typeof input[k] === "boolean") out[k] = input[k];
  for (const k of ["zoom", "music", "ambient", "effects"] as const)
    if (Number.isFinite(input[k]))
      out[k] = Math.min(
        k === "zoom" ? 1.45 : 1,
        Math.max(k === "zoom" ? 0.7 : 0, input[k]),
      );
  if (input.keys)
    for (const k of Object.keys(out.keys) as (keyof Settings["keys"])[]) {
      const name = input.keys[k];
      if (typeof name === "string" && /^[A-Za-z0-9]{1,24}$/.test(name))
        out.keys[k] = name;
    }
  return out;
}
export class Store {
  db: DatabaseSync;
  constructor(dir = "data") {
    if (dir !== ":memory:") mkdirSync(dir, { recursive: true });
    this.db = new DatabaseSync(
      dir === ":memory:" ? dir : dir + "/starport.sqlite",
    );
    this.db.exec(
      "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS drivers(id TEXT PRIMARY KEY,token TEXT UNIQUE,name TEXT UNIQUE,profile TEXT NOT NULL); CREATE TABLE IF NOT EXISTS ghosts(id TEXT,route TEXT,data TEXT NOT NULL,PRIMARY KEY(id,route))",
    );
  }
  open(token: string, name: string, car: number) {
    if (token) {
      const row = this.db
        .prepare("SELECT id,profile FROM drivers WHERE token=?")
        .get(digest(token));
      if (!row) throw Error("通行证无效，请重新登记");
      return {
        id: String(row.id),
        profile: JSON.parse(String(row.profile)) as Profile,
        token,
      };
    }
    if (!/^[a-zA-Z0-9_\u4e00-\u9fff]{1,10}$/.test(name))
      throw Error("昵称限 1 至 10 个汉字、字母、数字或下划线");
    if (![0, 2, 5].includes(car)) throw Error("请选择初始车辆");
    const profile: Profile = {
      name,
      car,
      cash: 5200,
      rep: 0,
      garage: { [car]: setup(car === 0 ? 2 : car === 5 ? 3 : 0) },
      settings: defaults(),
      best: {},
      paid: {},
      stats: { wins: 0, races: 0, escaped: 0, busted: 0 },
      found: [],
    };
    const id = randomBytes(10).toString("hex");
    token = randomBytes(32).toString("hex");
    if (this.db.prepare("SELECT 1 FROM drivers WHERE name=?").get(name))
      throw Error("此昵称已有车手使用");
    this.db
      .prepare("INSERT INTO drivers VALUES(?,?,?,?)")
      .run(id, digest(token), name, JSON.stringify(profile));
    return { id, profile, token };
  }
  replay(id: string, route: string): Ghost | undefined {
    const row = this.db
      .prepare("SELECT data FROM ghosts WHERE id=? AND route=?")
      .get(id, route);
    return row ? JSON.parse(String(row.data)) : undefined;
  }
  saveReplay(id: string, route: string, record: Ghost) {
    this.db
      .prepare("INSERT OR REPLACE INTO ghosts(id,route,data) VALUES (?,?,?)")
      .run(id, route, JSON.stringify(record));
  }
  save(id: string, u: Profile) {
    this.db
      .prepare("UPDATE drivers SET profile=? WHERE id=?")
      .run(JSON.stringify(u), id);
  }
  rank() {
    return this.db
      .prepare(
        "SELECT name,json_extract(profile,'$.rep') rep,json_extract(profile,'$.stats.wins') wins FROM drivers ORDER BY rep DESC,wins DESC LIMIT 10",
      )
      .all();
  }
}
