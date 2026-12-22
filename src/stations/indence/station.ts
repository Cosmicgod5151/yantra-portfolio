import type { CameraKey, Station, V3 } from "@/engine/contract";
import { RADIUS, Track } from "@/engine/track";
import { PLAN, PITCH, YAW, lookAt, type Plan } from "./plan.mjs";

/** Down flight j, one hop for every giant step, onto the next landing. */
function descend(t: Track, p: Plan, j: number) {
  const from = p.tip(j), to = p.tip(j + 1), n = p.steps, w = (to - from) / (n - 1), h = (p.floor(j) - p.floor(j + 1)) / n, z = p.lane(j);
  for (let i = 1; i <= n; i++) t.hop([from + w * (i - 0.5), p.floor(j) - h * i + RADIUS, z], 0.35).land({ voice: "stone", step: 6 - i, force: 0.45 }, 0.12);
  return t;
}
function build(p: Plan) {
  const t = new Track([0, 0, 0]);
  const y0 = p.rim + RADIUS;
  t.roll([[p.left[1] - 6, -0.6, 0], [p.left[1] - 1.5, y0, 0]], { seconds: 4 });
  const at: Record<string, number> = { rim: t.seconds };
  for (let k = 1; k <= 7; k++) {
    descend(t, p, k - 1);
    at["in" + k] = t.seconds;
    const dir = p.isRight(k) ? 1 : -1, y = p.floor(k) + RADIUS, a = p.tip(k), b = a + dir * 17, z0 = p.lane(k - 1), z1 = p.lane(k), zm = (z0 + z1) / 2;
    t.roll([[a + dir * 8, y, z0], [b, y, z0], [b + dir * 3, y, zm], [b, y, z1], [a + dir * 8, y, z1], [a + dir * 1.5, y, z1]], { seconds: 3.4, enter: 6, leave: 6 });
    at["out" + k] = t.seconds;
  }
  descend(t, p, 7);
  at.in8 = t.seconds;
  const y = p.floor(8) + RADIUS, x = p.left[1] - 4;
  t.roll([[x - 6, y, p.lane(7)], [x - 9, y, p.lane(7.5)], [x - 6, y, p.lane(8)], [x + 30, y, p.lane(8)], [150, y, p.lane(8)]], { seconds: 9, enter: 6, leave: 6 });
  const all = t.seconds, marks: Record<string, number> = {};
  for (const [k, v] of Object.entries(at)) marks[k] = v / all;
  return { track: t.done(), marks };
}
export const WIDE = build(PLAN.wide), TALL = build(PLAN.tall);

/** One view: point p lands a units right of the middle of the screen and b units above it; w and h units fit. */
const view = (at: number, p: V3, a: number, b: number, w: number, h: number, horizon = 0.5): CameraKey =>
  ({ at, look: lookAt(p, a, b), yaw: YAW, pitch: PITCH, fit: [w * 0.94, h * 0.9], words: "none", horizon });

function cameras(p: Plan, m: Record<string, number>, tall: boolean): CameraKey[] {
  const keys: CameraKey[] = [];
  const mid: V3 = [(p.left[0] + p.right[1]) / 2, p.floor(8) / 2, 20];
  if (tall) keys.push(view(0.03, mid, 0, 20, 78, 168, 0.3), view(0.05, mid, 0, 20, 78, 168, 0.3));
  else keys.push(view(0.03, mid, 24, -3, 208, 130, 0.3), view(0.05, mid, 24, -3, 208, 130, 0.3));
  for (let k = 1; k <= 7; k++) {
    const right = p.isRight(k), t: V3 = [p.tip(k), p.floor(k), p.face(k - 1)];
    const one = (u: number) => tall ? view(u, [(p.zone(k)[0] + p.zone(k)[1]) / 2, p.floor(k), p.face(k - 1)], 0, 0, 20.5, 44.4, 0.5) : view(u, t, right ? 4 : -4, right ? -3 : -1.5, 52, 32.5, 0.5);
    keys.push(one(m["in" + k]), one(m["out" + k]));
  }
  const b: V3 = [(p.left[0] + p.right[1]) / 2, p.floor(8), p.lane(8)];
  if (tall) keys.push(view(m.in8 + 0.01, [p.left[1], p.floor(8), p.lane(8)], 0, 0, 24, 52, 0.3), view(0.97, [130, p.floor(8), p.lane(8)], 0, 0, 24, 52, 0.4));
  else keys.push(view(m.in8 + 0.01, b, 0, -4, 80, 50, 0.3), view(0.97, [120, p.floor(8), p.lane(8)], 0, -4, 60, 37.5, 0.45));
  return keys;
}

const indence: Station = {
  slug: "indence", order: 2, title: "Indence", time: [0.12, 0.42],
  oneLine: "Indence answers cancer-treatment questions, and checks every sentence against the study it came from.",
  ...WIDE.track, formation: "sky", formations: [{ name: "sky", from: 0, to: 0 }],
  camera: cameras(PLAN.wide, WIDE.marks, false),
  room: "well", skills: ["Python"], claims: [], poster: "/posters/indence", posterAt: 0.3,
  tall: { ...TALL.track, camera: cameras(PLAN.tall, TALL.marks, true) },
};
export default indence;
