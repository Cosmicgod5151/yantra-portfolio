// Where the words and the world meet when the words stand on the ground (words: "below").
// The camera and the page's CSS read the same numbers, so a letter carved in a wall and a letter
// printed on the page share one grid at every screen size. All values are fractions of the screen.
import type { Layout } from "./contract.ts";

export interface Area { left: number; right: number; top: number; ground: number }

export const STAGE: Record<Layout, Area> = {
  wide: { left: 0.0444, right: 0.944, top: 0.075, ground: 0.742 },
  tall: { left: 0.0444, right: 0.9556, top: 0.062, ground: 0.645 },
};

/** One unit of the world, at the front of the scene, as a CSS length. fit is the camera key's own. */
export function unit(layout: Layout, [w, h]: [number, number]) {
  const a = STAGE[layout], n = (v: number) => +(v * 100).toFixed(4);
  return `min(${n((a.ground - a.top) / h)}svh, ${n((a.right - a.left) / w)}cqw)`;
}
