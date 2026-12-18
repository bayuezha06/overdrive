import { type Settings } from "../../packages/game-data";
import { type State } from "../../packages/protocol";
import { dist } from "../../packages/map-data";
export class Sound {
  ctx?: AudioContext;
  music!: GainNode;
  effects!: GainNode;
  env!: GainNode;
  engine!: OscillatorNode;
  motor!: GainNode;
  noise!: GainNode;
  skid!: GainNode;
  wind!: BiquadFilterNode;
  beat = 0;
  next = 0;
  lastHit = 0;
  gear = "";
  prev = 0;
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    const bus = (parent: AudioNode) => {
      let v = c.createGain();
      v.gain.value = 0;
      v.connect(parent);
      return v;
    };
    this.music = bus(c.destination);
    this.effects = bus(c.destination);
    this.env = bus(c.destination);
    this.motor = bus(this.effects);
    this.engine = c.createOscillator();
    this.engine.setPeriodicWave(
      c.createPeriodicWave(
        new Float32Array(8),
        new Float32Array([0, 1, 0.25, 0.15, 0.45, 0.1, 0.07, 0.09]),
      ),
    );
    this.engine.connect(this.motor);
    this.engine.start();
    this.noise = bus(this.env);
    this.skid = bus(this.effects);
    const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      arr = buffer.getChannelData(0);
    for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    this.wind = c.createBiquadFilter();
    src.connect(this.wind);
    this.wind.connect(this.noise);
    const tire = c.createBiquadFilter();
    tire.type = "bandpass";
    tire.frequency.value = 1500;
    src.connect(tire);
    tire.connect(this.skid);
    this.cue("go");
  }
  tone(
    hz: number,
    len: number,
    vol: number,
    type: OscillatorType = "sine",
    delay = 0,
    bus = this.effects,
    to = hz,
  ) {
    const c = this.ctx;
    if (!c) return;
    const o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  cue(s: string) {
    const map: Record<string, number[]> = {
      ready: [440, 440, 440],
      go: [659, 988],
      buy: [523, 659, 784, 1046],
      win: [523, 784, 988, 1046],
      warn: [740, 440, 740],
      tap: [620],
    };
    map[s]?.forEach((f, i) =>
      this.tone(
        f,
        s === "tap" ? 0.09 : 0.34,
        0.14,
        "triangle",
        i * (s === "ready" ? 1 : 0.12),
      ),
    );
  }
  update(s: State, o: Settings, rev: number, gear: string) {
    if (!this.ctx) return;
    const c = this.ctx,
      t = c.currentTime,
      p = s.me;
    const change = (param: AudioParam, v: number) =>
      param.setTargetAtTime(v, t, 0.07);
    change(this.effects.gain, document.hidden ? 0 : o.effects);
    change(this.music.gain, document.hidden ? 0 : o.music);
    change(this.env.gain, document.hidden ? 0 : o.ambient);
    change(this.engine.frequency, (41 + p.car * 4) * (1 + rev * 2.6));
    change(this.motor.gain, p.keys & 1 ? 0.165 : 0.052);
    change(this.wind.frequency, s.rain ? 4300 : 565);
    change(
      this.noise.gain,
      (s.rain ? 0.14 : 0.04) + (p.y > -25 ? 0.067 * (1 + Math.sin(t)) : 0),
    );
    change(
      this.skid.gain,
      Math.min(
        0.46,
        Math.max(0, p.slip - 2) * 0.05 + (p.keys & 2 && rev > 0.5 ? 0.07 : 0),
      ),
    );
    if (gear !== this.gear)
      this.tone(120, 0.11, 0.2, "triangle", 0, this.effects, 42);
    this.gear = gear;
    if (p.hit > 4 && t > this.lastHit + 0.4) {
      this.tone(173, 0.32, 0.4, "sawtooth", 0, this.effects, 28);
      this.lastHit = t;
    }
    let horn = [p, ...s.others].some((b) => b.keys & 128 && dist(p, b) < 35);
    if (horn && !this.prev) {
      this.tone(330, 0.42, 0.13, "square");
      this.tone(409, 0.41, 0.075, "square");
    }
    this.prev = +horn;
    if (t < this.next) return;
    let i = this.beat++,
      fast = s.heat || s.race,
      interval = fast ? 0.184 : 0.267;
    this.next = t + interval;
    if (s.others.some((b) => b.siren && dist(p, b) < 38) && i % 2 === 0)
      this.tone(
        i % 4 ? 650 : 920,
        0.5,
        0.098,
        "triangle",
        0,
        this.effects,
        i % 4 ? 920 : 650,
      );
    const base = (s.heat ? [110, 98, 110, 116.54] : [130.81, 110, 87.31, 98])[
      Math.floor(i / 8) % 4
    ];
    if (i % 2 === 0) this.tone(135, 0.18, 0.34, "sine", 0, this.music, 42);
    if (!(i % 8))
      for (let k of [2, 2.5, 3, 3.75])
        this.tone(base * k, interval * 10, 0.069, "triangle", 0, this.music);
    if (i % 2 === 0 || fast)
      this.tone(
        base * (i % 3 ? 1 : 0.5),
        0.37,
        0.18,
        "triangle",
        0,
        this.music,
      );
    const pitch = [2, 0, 3, 3.75, 0, 4, 5, 3.75, 0, 3, 2.5, 0, 3.75, 3, 2, 0][
      i % 16
    ];
    if (pitch) this.tone(base * pitch, 0.51, 0.085, "sine", 0, this.music);
  }
}
