// The five heaps of pigment, one for each colour family of papers. Every paper takes the same room, so
// the size of a heap is true to the number of papers in it: volume grows with the count.
// Shared by formation.mjs, which lays down the grains, and Scene.tsx, which draws the heaps under them.

/** Height of a heap for a radius of 1. Dry pigment is steep. */
const STEEP = 0.86;
/** Radius of a heap of one paper. Then where the heaps stand, seen by the one viewpoint: to the right of the fork's foot, and towards us. */
const PLAN = {
  wide: { one: 0.42, places: [[-13, 40], [4, 40], [20.5, 40], [36.5, 40], [51.5, 40]] },
  tall: { one: 0.27, places: [[-17, 34], [-8.3, 34], [0.3, 34], [8.8, 34], [16.8, 34]] },
};
const YAW = (25 * Math.PI) / 180, c = Math.cos(YAW), s = Math.sin(YAW);
/** @param {ArrayLike<number>} counts @param {"wide" | "tall"} layout */
export function heaps(counts, layout) {
  const { one, places } = PLAN[layout];
  return places.map(([right, near], i) => { const r = one * Math.cbrt(counts[i]); return { x: right * c + near * s, z: near * c - right * s, r, h: r * STEEP }; });
}
/** The shape of a heap: height (0 to 1) at a distance q from its middle (1 is the foot). Round at the top, a soft foot. */
export function slope(q) {
  const p = 1 - Math.sqrt(q * q + 0.002);
  return (p + Math.sqrt(p * p + 0.0009)) / 2;
}
