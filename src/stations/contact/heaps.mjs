// The five heaps of pigment, one for each colour family of papers. Every paper takes the same room, so
// the size of a heap is true to the number of papers in it: volume grows with the count.
// Shared by formation.mjs, which lays down the grains, and Scene.tsx, which draws the heaps under them.

/** Height of a heap for a radius of 1. Dry pigment is steep. */
const STEEP = 0.86;
/** Radius of a heap of one paper, and where the heaps stand: x and z, in the order of the families. */
const PLAN = {
  wide: { one: 0.444, places: [[-2, 21], [17.3, 21], [36, 21], [54.4, 21], [71.8, 21]] },
  tall: { one: 0.3, places: [[-12, 19], [-2, 19], [8, 19], [-7, 29], [3, 29]] },
};
/** @param {ArrayLike<number>} counts @param {"wide" | "tall"} layout */
export function heaps(counts, layout) {
  const { one, places } = PLAN[layout];
  return places.map(([x, z], i) => { const r = one * Math.cbrt(counts[i]); return { x, z, r, h: r * STEEP }; });
}
/** The shape of a heap: height (0 to 1) at a distance q from its middle (1 is the foot). Round at the top, a soft foot. */
export function slope(q) {
  const p = 1 - Math.sqrt(q * q + 0.002);
  return (p + Math.sqrt(p * p + 0.0009)) / 2;
}
