export const cars = [
  {
    name: "青梅  •  M3",
    cls: "C",
    price: 0,
    len: 3.65,
    width: 1.71,
    kg: 890,
    top: 162,
    acc: 8.1,
    turn: 2.68,
    grip: 10,
    brake: 14,
    slide: 1.25,
  },
  {
    name: "飞燕  •  S4",
    cls: "B",
    price: 3500,
    len: 4.23,
    width: 1.79,
    kg: 1180,
    top: 186,
    acc: 9,
    turn: 2.43,
    grip: 11,
    brake: 15,
    slide: 1.2,
  },
  {
    name: "潮汐  •  R7",
    cls: "B",
    price: 4800,
    len: 4.46,
    width: 1.87,
    kg: 1260,
    top: 211,
    acc: 9.6,
    turn: 2.21,
    grip: 8.6,
    brake: 14,
    slide: 1.53,
  },
  {
    name: "赤焰  •  V8",
    cls: "A",
    price: 8400,
    len: 4.94,
    width: 1.97,
    kg: 1650,
    top: 252,
    acc: 10.1,
    turn: 1.85,
    grip: 7.3,
    brake: 13,
    slide: 1.6,
  },
  {
    name: "流星  •  GT",
    cls: "S",
    price: 18000,
    len: 4.72,
    width: 2.04,
    kg: 1470,
    top: 283,
    acc: 11.4,
    turn: 1.92,
    grip: 9,
    brake: 16,
    slide: 1.27,
  },
  {
    name: "松风  •  86",
    cls: "C",
    price: 2100,
    len: 4.65,
    width: 1.82,
    kg: 1390,
    top: 178,
    acc: 7.6,
    turn: 2.15,
    grip: 8,
    brake: 13,
    slide: 1.5,
  },
];
export const paints = [
  "#fff0c8",
  "#ff544a",
  "#52e6bb",
  "#5597ff",
  "#ffbf43",
  "#d294ff",
  "#425277",
  "#fafaff",
];
export const parts = [
  ["车漆", 240],
  ["轮毂", 300],
  ["尾翼", 480],
  ["贴花", 160],
  ["车灯", 180],
  ["底盘灯", 360],
  ["引擎", 900],
  ["轮胎", 750],
  ["刹车", 600],
  ["悬挂", 800],
  ["变速箱", 900],
  ["轻量化", 1200],
] as const;
export const setup = (paint = 0) => [paint, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
export const choices = [
  ["象牙", "赤红", "薄荷", "海蓝", "琥珀", "烟紫", "青灰", "雪白"],
  ["银五辐", "金六辐", "翠八辐"],
  ["原厂", "小鸭尾", "高脚翼"],
  ["原厂", "朱砂", "墨黑"],
  ["原厂", "冰蓝", "琥珀"],
  ["关闭", "青色", "紫色"],
  ["原厂", "街道", "高压", "轻涡轮"],
  ["原厂", "运动", "半热熔", "雨胎"],
  ["原厂", "通风", "陶瓷", "后偏置"],
  ["原厂", "短簧", "赛道", "漂移"],
  ["原厂", "六速", "长齿", "密齿"],
  ["原厂", "铝件", "碳纤", "减重笼"],
];
export const builds = [
  {
    name: "山猫",
    desc: "连续甩尾 · 漂移悬挂与密齿变速箱",
    values: [1, 0, 3, 3, 3, 1],
  },
  {
    name: "雨燕",
    desc: "湿地制动 · 排水胎与轻涡轮",
    values: [3, 3, 2, 1, 0, 0],
  },
  {
    name: "长风",
    desc: "高速巡航 · 高压引擎与长齿比",
    values: [2, 2, 1, 0, 2, 1],
  },
  {
    name: "还原",
    desc: "恢复原厂性能，保留外观和已购配件",
    values: [0, 0, 0, 0, 0, 0],
  },
];
// Per-car bitsets. An older profile implicitly owns its fitted parts.
export function order(
  m: number[],
  owned: number[] | undefined,
  id: number,
  value: number,
  kit = false,
) {
  if (
    !Number.isInteger(id) ||
    !Number.isInteger(value) ||
    !(kit ? builds[id] : choices[id]?.[value])
  )
    return;
  const next = m.slice();
  if (kit) next.splice(6, 6, ...builds[id].values);
  else next[id] = value;
  let cost = 0;
  const inventory = parts.map(([, price], i) => {
    const have = (owned?.[i] ?? 0) | 1 | (1 << m[i]);
    if (!(have & (1 << next[i]))) cost += price;
    return have | (1 << next[i]);
  });
  return { next, cost, inventory, changed: next.some((v, i) => m[i] !== v) };
}
export function spec(id: number, m: number[]) {
  const c = cars[id] || cars[1];
  const [engine, tires, brakes, suspension, gear, weight] = m.slice(6);
  return {
    ...c,
    acc:
      c.acc *
      (1 +
        [0, 0.05, 0.1, 0.085][engine] +
        [0, 0.02, 0.04, 0.01][weight] +
        [0, 0, -0.06, 0.09][gear]),
    grip:
      c.grip *
      (1 +
        [0, 0.06, 0.12, -0.04][tires] +
        [0, 0, 0.015, -0.05][suspension] +
        (weight === 3 ? 0.035 : 0)),
    wetGrip: [0.81, 0.81, 0.69, 0.97][tires],
    brake: c.brake + [0, 1, 2, -0.35][brakes] + (weight === 3 ? 0.6 : 0),
    turn:
      c.turn + [0, 0.065, 0.13, 0.045][suspension] + (engine === 2 ? -0.06 : 0),
    top: c.top + [0, 9, 18, -12][gear] + [0, 0, 5, -4][engine],
    kg: c.kg - [0, 40, 80, 30][weight],
    slide:
      c.slide *
      (1 +
        (brakes === 3 ? 0.08 : 0) +
        (suspension === 3 ? 0.095 : 0) -
        (tires === 2 ? 0.065 : 0)),
    response: suspension === 3 ? 1.21 : 1,
  };
}
export const actions = {
  gas: "加速",
  stop: "制动 / 倒车",
  left: "左转",
  right: "右转",
  slide: "手刹",
  boost: "增压",
  flash: "闪灯",
  horn: "鸣笛",
  interact: "交互",
  map: "地图",
  players: "车手",
  menu: "菜单",
  duel: "双闪约战",
  reset: "安全复位",
  give: "停车认罚",
  no: "拒绝",
  signalL: "左灯",
  signalR: "右灯",
  chat: "附近消息",
};
export type Act = keyof typeof actions;
export const defaults = () => ({
  zoom: 1,
  follow: false,
  low: false,
  ghost: true,
  nav: true,
  invite: true,
  boost: true,
  music: 0.23,
  effects: 0.44,
  ambient: 0.2,
  keys: {
    gas: "KeyW",
    stop: "KeyS",
    left: "KeyA",
    right: "KeyD",
    slide: "Space",
    boost: "ShiftLeft",
    flash: "KeyF",
    horn: "KeyH",
    interact: "KeyE",
    map: "KeyM",
    players: "Tab",
    menu: "Escape",
    duel: "KeyQ",
    reset: "KeyR",
    give: "KeyG",
    no: "KeyN",
    signalL: "KeyZ",
    signalR: "KeyX",
    chat: "Enter",
  } as Record<Act, string>,
});
export const bits: Act[] = [
  "gas",
  "stop",
  "left",
  "right",
  "slide",
  "boost",
  "flash",
  "horn",
  "give",
  "signalL",
  "signalR",
];
export type Settings = ReturnType<typeof defaults>;
