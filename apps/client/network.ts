import { shallowRef, ref } from "vue";
import {
  type Actor,
  type State,
  type Profile,
  type Ghost,
} from "../../packages/protocol";
import { spec } from "../../packages/game-data";
import { step, wrap } from "../../packages/physics";
import { dist } from "../../packages/map-data";
import { Decoder } from "../../packages/protocol/delta";
import { Timeline } from "../../packages/protocol/smoothing";
import { Sound } from "./audio";
export class City {
  sound = new Sound();
  user = ref<Profile>();
  state = shallowRef<State>();
  note = ref("");
  error = ref("");
  connected = ref(false);
  board = ref<{ name: string; rep: number; wins: number }[]>([]);
  ghost?: Ghost;
  replay(): Actor | undefined {
    const r = this.state.value?.race,
      g = this.ghost;
    if (
      !this.me ||
      !r ||
      r.phase !== "竞速" ||
      r.count !== 1 ||
      !g ||
      !this.user.value?.settings.ghost
    )
      return;
    let f = (r.t + (performance.now() - this.since) * 0.06) / 10,
      i = Math.floor(f),
      t = f - i;
    let a = g.frames[i],
      b = g.frames[i + 1];
    if (!a || !b) return;
    return {
      ...this.me,
      keys: 0,
      hazard: false,
      car: g.car,
      m: g.m,
      id: "ghost",
      name: "",
      x: (a[0] + (b[0] - a[0]) * t) / 100,
      y: (a[1] + (b[1] - a[1]) * t) / 100,
      a: a[2] / 1000 + wrap((b[2] - a[2]) / 1000) * t,
    };
  }
  ws?: WebSocket;
  me?: Actor;
  timeline = new Timeline();
  others = this.timeline.live;
  ackMs = ref(0);
  sent = new Map<number, number>();
  serial = 0;
  since = 0;
  priority = 0;
  timer = 0;
  closed = false;
  last = 0;
  pending: { n: number; k: number }[] = [];
  show(s: string) {
    if (s.includes(" km/h")) this.priority = performance.now() + 4200;
    if (this.priority > performance.now() && !s.includes(" km/h")) {
      this.note.value =
        this.note.value.split("\n").slice(0, 2).join("\n") + "\n" + s;
      return;
    }
    this.note.value = s;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => (this.note.value = ""), 4800);
  }
  connect() {
    const decoder = new Decoder();
    const ws = (this.ws = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/city",
    ));
    ws.onopen = () => {
      this.connected.value = true;
      this.error.value = "";
      const token = localStorage.getItem("starport");
      if (token) this.send("enter", { token, name: "", car: 0 });
    };
    ws.onclose = (e) => {
      this.connected.value = false;
      if (e.code === 4001) {
        this.closed = true;
        this.error.value = "此车手已在另一页面登录";
        return;
      }
      if (!this.closed) setTimeout(() => this.connect(), 1350);
    };
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.error) {
        this.error.value = data.error;
        if (data.error.includes("通行证")) localStorage.removeItem("starport");
      }
      if (data.token) {
        localStorage.setItem("starport", data.token);
        this.error.value = "";
        this.serial = 0;
        this.pending.length = 0;
        this.timeline.reset();
        this.sent.clear();
        this.state.value = undefined;
        this.ghost = undefined;
        this.me = undefined;
      }
      if ("ghost" in data) this.ghost = data.ghost ?? undefined;
      if (data.user) this.user.value = data.user;
      if (data.notice) this.show(data.notice);
      if (data.sound) this.sound.cue(data.sound);
      if (data.board) this.board.value = data.board;
      if (data.delta) this.receive(decoder.unpack(data.delta));
    };
  }
  send(kind: string, extra: object = {}) {
    if (this.ws?.readyState === 1)
      this.ws.send(JSON.stringify({ kind, ...extra }));
  }
  receive(s: State) {
    this.state.value = s;
    this.since = performance.now();
    const stamp = this.sent.get(s.ack);
    if (stamp != null) {
      this.ackMs.value = Math.round(this.since - stamp);
      for (const n of this.sent.keys()) if (n <= s.ack) this.sent.delete(n);
    }
    this.pending = this.pending.filter((v) => v.n > s.ack);
    const next = { ...s.me };
    if (s.race?.phase !== "发车")
      for (let v of this.pending)
        step(next, v.k, spec(next.car, next.m), s.rain);
    const p = this.me;
    if (p && dist(p, next) < 3 && s.race?.phase !== "发车") {
      next.x += (p.x - next.x) * 0.6;
      next.y += (p.y - next.y) * 0.6;
      next.a += wrap(p.a - next.a) * 0.45;
    }
    this.me = next;
    this.timeline.push(s.tick, s.others, this.since);
  }
  input(k: number, force = false) {
    if (!this.connected.value || !this.state.value) return;
    if (force || performance.now() - this.last > 85) {
      this.send("input", { id: ++this.serial, value: k });
      this.last = performance.now();
      this.sent.set(this.serial, this.last);
      if (this.sent.size > 128) this.sent.delete(this.serial - 128);
    }
  }
  predict(k: number, dt: number) {
    const s = this.state.value,
      p = this.me;
    if (!s || !p || !this.connected.value) return;
    if (!this.user.value?.settings.boost) k &= ~32;
    this.input(k);
    if (s.race?.phase !== "发车") {
      const c = spec(p.car, p.m);
      for (let i = 0; i < dt; i++) {
        step(p, k, c, s.rain);
        if (this.pending.length < 10) this.pending.push({ n: this.serial, k });
      }
      p.keys = k;
    }
    this.timeline.sample(performance.now());
  }
}
