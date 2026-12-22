// The well itself: nine walls standing one in front of the other, and the white ribbon of giant steps
// that folds down them from the rim to the water.
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import type { Plan } from "./plan.mjs";

type P = [number, number];

/** The quiet wall behind each level. wall(k) is what stands behind instrument k. */
const WALLS: Paint[] = ["cobalt", "plum", "cobalt", "ink", "plum", "cobalt", "ink", "plum", "cobalt", "ink"];
export const wall = (k: number) => WALLS[k];

/** The top line of flight j: landing j, the giant steps, then landing j + 1. From its high end to its low end. */
export function profile(p: Plan, j: number): P[] {
  const a = p.zone(j), b = p.zone(j + 1), right = p.isRight(j), from = p.tip(j), to = p.tip(j + 1), hi = p.floor(j), lo = p.floor(j + 1);
  const n = p.steps, w = (to - from) / (n - 1), h = (hi - lo) / n, out: P[] = [[right ? a[1] : a[0], hi], [from, hi]];
  for (let i = 1; i <= n; i++) { out.push([from + w * (i - 1), hi - h * i]); if (i < n) out.push([from + w * i, hi - h * i]); }
  out.push([right ? b[0] : b[1], lo]);
  return out;
}

/** All the walls and the ribbon, in one shape. */
export function well(m: Mason, p: Plan) {
  const bottom = p.floor(8) - 6, thick = 1.1;
  // Behind the first landing, up to the rim.
  m.box({ at: [(p.left[1] + p.right[1]) / 2, bottom, p.face(-1) - p.deep / 2], size: [p.right[1] - p.left[1], p.rim - bottom, p.deep], paint: wall(1) });
  for (let j = 0; j < 8; j++) {
    const top = profile(p, j), dir = p.isRight(j) ? -1 : 1;
    const x0 = top[0][0], x1 = top[top.length - 1][0];
    m.slab({ at: [0, 0, p.face(j)], depth: p.deep, paint: wall(j + 2), shape: [[x0, bottom], ...top.map(([x, y]): P => [x, y - 0.4]), [x1, bottom]] });
    const under = top.map(([x, y], i): P => [i === 0 || i === top.length - 1 ? x : x - dir * thick, y - thick]).reverse();
    m.slab({ at: [0, 0, p.face(j) + 0.3], depth: p.deep + 0.3, paint: "bone", shape: [...top, ...under] });
  }
}
