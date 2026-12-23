// The section drawing of the well, in plain numbers. The 3D, the marble's track, the camera, the words
// and the grains all read this one file, so nothing can drift apart.
//
//   rim ──┐                       Seven landings, right and left in turn. Each flight of giant steps
//         └╲__ 1 gate             stands one lane (deep) in front of the one above it, like the far wall
//   2 sort __╱                    of a stepped well. "Wall j" carries landing j and flight j. Its face is
//         ╲__ 3 search            the quiet wall behind the instrument two levels down, and the wall the
//   4 rank __╱                    words of the next level stand on.
//         ╲__ 5 appraise
//   6 write __╱                   Everything stands in units: a doorway is 1 wide and 2 high.
//         ╲__ 7 weigh
//   water ~~~~~~~~~~~~ → the plain
//
// @ts-check

/** @typedef {[number, number, number]} V3 */

export const YAW = 25, PITCH = 17;
const rad = Math.PI / 180, sy = Math.sin(YAW * rad), cy = Math.cos(YAW * rad), sp = Math.sin(PITCH * rad), cp = Math.cos(PITCH * rad);
/** What the screen's right and up are in the world. */
export const RIGHT = /** @type {V3} */ ([cy, 0, -sy]), UP = /** @type {V3} */ ([-sy * sp, cp, -cy * sp]);
/** The point to look at so that p lands a units right and b units above it on screen. @param {V3} p @param {number} a @param {number} b */
export const lookAt = (p, a, b) => /** @type {V3} */ ([0, 1, 2].map((i) => p[i] - RIGHT[i] * a - UP[i] * b));

/** From the tip of a landing to the middle of its instrument. */
export const SPOT = 12.4;

/**
 * @param {{ left: [number, number], right: [number, number], drop: number, last: number, window: [number, number] }} o
 *   left and right: from where to where the landings run. drop: from landing to landing. last: from landing 7 to the quay.
 *   window: how many units of the world the screen shows at each level.
 */
function make({ left, right, drop, last, window }) {
  const rim = -2.9, deep = 7;
  /** The floor of landing k. 0 is the rim, 8 the quay at the water. @param {number} k */
  const floor = (k) => (k <= 7 ? rim - drop * k : rim - drop * 7 - last);
  /** Middle of the lane that flight j runs in. @param {number} j */
  const lane = (j) => deep * j;
  /** The face of wall j. @param {number} j */
  const face = (j) => deep * j + deep / 2;
  /** Odd landings are on the right. The rim is on the left. @param {number} k */
  const isRight = (k) => k % 2 === 1;
  /** @param {number} k @returns {[number, number]} */
  const zone = (k) => (isRight(k) ? right : left);
  /** The end of landing k where both its flights meet: the tip of the zigzag. @param {number} k */
  const tip = (k) => (isRight(k) ? right[0] : left[1]);
  /** 1 if landing k runs to the right from its tip, -1 if to the left. @param {number} k */
  const dir = (k) => (isRight(k) ? 1 : -1);
  /** Where instrument k stands: the middle of its foot, on the wall behind it. @param {number} k @returns {V3} */
  const stand = (k) => [tip(k) + dir(k) * SPOT, floor(k), face(k - 2)];
  // The plain the well opens onto. The way out runs 2.9 above it, like every channel in the world.
  const plain = floor(8) - 2.6, pool = plain + 0.35;
  return { left, right, drop, last, window, rim, deep, steps: 6, floor, lane, face, isRight, zone, tip, dir, stand, plain, pool, out: /** @type {V3} */ ([left[1] + 146, plain + 2.9, deep * 8]) };
}
/** @typedef {ReturnType<typeof make>} Plan */

export const PLAN = {
  wide: make({ left: [2.5, 25], right: [51, 74], drop: 15.4, last: 14, window: [54, 33.75] }),
  tall: make({ left: [2.5, 23.5], right: [39.5, 60.5], drop: 14, last: 22, window: [21, 45.5] }),
};

/** Level 3: the map of all papers, a cloud held by a half ring with a lamp on each horn. at is its middle, from the foot of the instrument. */
export const MAP = { at: /** @type {V3} */ ([0, 8, 4]), size: 6.9, flat: 0.45, spin: 62 * rad, ring: 7.6, horn: 24 };

/** Level 5: the drawing on the wall. Left edge, right edge, lowest and highest row, from the foot of the instrument. */
export const PLOT = { left: -8.4, right: 7, low: 3.3, high: 13.4, z: 0.35, from: 0.2, to: 1.2 };
/** Where a hazard ratio stands on the ruler. Its scale is logarithmic, as in every forest plot: half and double are equally far from 1. @param {number} v */
export const onRuler = (v) => PLOT.left + ((PLOT.right - PLOT.left) * Math.log(v / PLOT.from)) / Math.log(PLOT.to / PLOT.from);
/** Height of row i of n. @param {number} i @param {number} n */
export const rowAt = (i, n) => PLOT.high - ((PLOT.high - PLOT.low) * i) / (n - 1);

/** The water: from where to where it lies, and the places of the seven stars in it, from its middle, as shares of half its size. */
export const POOL = { left: 2.5, right: 62, back: 0, front: 34 };
/** @type {{ wide: [number, number][], tall: [number, number][] }} */
export const SEVEN = {
  wide: [[-0.52, -0.3], [-0.3, 0.12], [-0.06, -0.38], [0.12, 0.2], [0.34, -0.12], [0.55, 0.3], [0.7, -0.34]],
  tall: [[-0.62, -0.46], [-0.52, 0.14], [-0.34, -0.52], [-0.26, 0.28], [-0.06, -0.2], [0.03, 0.44], [0.17, -0.5]],
};
