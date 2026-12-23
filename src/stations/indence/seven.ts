import type { V3 } from "@/engine/contract";
import { POOL, SEVEN, type Plan } from "./plan.mjs";

/** The seven stars in the water, in the well's own units. */
export const sevenAt = (p: Plan): V3[] => {
  const w = (POOL.right - POOL.left) / 2, d = (POOL.front - POOL.back) / 2;
  return SEVEN.map(([x, z]): V3 => [POOL.left + w + x * w, p.pool + 0.1, p.face(8) + POOL.back + d + z * d]);
};
