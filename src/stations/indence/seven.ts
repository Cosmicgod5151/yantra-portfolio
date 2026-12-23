import type { Layout, V3 } from "@/engine/contract";
import { PLAN, POOL, SEVEN } from "./plan.mjs";

/** The seven stars in the water, in the well's own units. */
export const sevenAt = (layout: Layout): V3[] => {
  const p = PLAN[layout], w = (POOL.right - POOL.left) / 2, d = (POOL.front - POOL.back) / 2;
  return SEVEN[layout].map(([x, z]): V3 => [POOL.left + w + x * w, p.pool + 0.1, p.face(8) + POOL.back + d + z * d]);
};
