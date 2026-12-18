// Active pursuit score in ticks. Search duration is independent of heat growth.
// Higher tiers commit to one side in timed waves. A coast phase leaves
// space for a clean counter-move and prevents repeated side impacts.
export function wave(heat: number, elapsed: number) {
  if (heat < 4) return 0;
  const interval = heat === 4 ? 420 : 330,
    active = heat === 4 ? 198 : 212;
  const t = Math.max(0, elapsed - pursuitTier(heat).score);
  return t % interval < active
    ? Math.floor(t / interval) % 2 === 0
      ? 1
      : -1
    : 0;
}
export const tiers = [
  {
    score: 0,
    units: 1,
    cap: 54,
    acc: 13,
    turn: 2.75,
    seconds: 10,
    title: "巡警追击",
  },
  {
    score: 1200,
    units: 2,
    cap: 63,
    acc: 14,
    turn: 2.75,
    seconds: 10,
    title: "增援抵达",
  },
  {
    score: 2800,
    units: 3,
    cap: 72,
    acc: 16,
    turn: 2.83,
    seconds: 11,
    title: "高速巡警出动",
  },
  {
    score: 4500,
    units: 4,
    cap: 76,
    acc: 17,
    turn: 2.89,
    seconds: 13,
    title: "前方交叉拦截",
  },
  {
    score: 6600,
    units: 5,
    cap: 79,
    acc: 18,
    turn: 2.94,
    seconds: 15,
    title: "多路围追",
  },
] as const;
export const pursuitTier = (heat: number) =>
  tiers[Math.max(0, Math.min(heat - 1, tiers.length - 1))];
export const heatAt = (score: number) =>
  tiers.reduce((n, t) => n + Number(t.score <= score), 0);
