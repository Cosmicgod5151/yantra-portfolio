// The section drawing of the well, in plain numbers. The 3D, the marble's track, the camera, the words
// and the grains all read this one file, so nothing can drift apart.
//
//   rim ──┐                       Seven landings, right and left in turn. Each flight of giant steps
//         └╲__ 1 gate             stands one lane (deep) in front of the one above it, like the far wall
//   2 sort __╱                    of a stepped well. "mass j" is the wall that carries landing j and
//         ╲__ 3 search            flight j. Its face is the quiet wall behind the instrument two levels
//   4 rank __╱                    down, and the wall the words of the next level stand on.
//         ╲__ 5 appraise
//   6 write __╱
//         ╲__ 7 weigh
//   water ~~~~~~~~~~~~ → out
//
// @ts-check

/** @typedef {[number, number, number]} V3 */

export const YAW = 25, PITCH = 17;
const rad = Math.PI / 180, sy = Math.sin(YAW * rad), cy = Math.cos(YAW * rad), sp = Math.sin(PITCH * rad), cp = Math.cos(PITCH * rad);
/** What a unit to the right, up and towards us does on screen (to the right, up). */
export const RIGHT = /** @type {V3} */ ([cy, 0, -sy]), UP = /** @type {V3} */ ([-sy * sp, cp, -cy * sp]);

/**
 * @param {{ left: [number, number], right: [number, number], drop: number, deep: number, steps: number, last: number }} o
 */
function make({ left, right, drop, deep, steps, last }) {
  const rim = -2.9;
  /** The floor of landing k. 0 is the rim, 8 the water's edge. @param {number} k */
  const floor = (k) => (k <= 7 ? rim - drop * k : rim - drop * 7 - last);
  /** Middle of the lane flight j runs in, and the face of mass j. @param {number} j */
  const lane = (j) => deep * j;
  /** @param {number} j */
  const face = (j) => deep * j + deep / 2;
  /** Odd landings are on the right. The rim is on the left. @param {number} k */
  const isRight = (k) => k % 2 === 1;
  /** Left and right end of landing k. @param {number} k @returns {[number, number]} */
  const zone = (k) => (isRight(k) ? right : left);
  /** The end of landing k where both its flights meet: the tip of the zigzag. @param {number} k */
  const tip = (k) => (isRight(k) ? right[0] : left[1]);
  return { left, right, drop, deep, steps, last, rim, floor, lane, face, isRight, zone, tip };
}
/** @typedef {ReturnType<typeof make>} Plan */

export const PLAN = {
  wide: make({ left: [2.5, 28], right: [54, 80], drop: 14, deep: 7, steps: 6, last: 11 }),
  tall: make({ left: [2.5, 24], right: [40, 62], drop: 15.6, deep: 7, steps: 6, last: 10 }),
};

/** The point to look at so that p lands a units right and b units above it on screen. @param {V3} p @param {number} a @param {number} b @returns {V3} */
export const lookAt = (p, a, b) => /** @type {V3} */ ([0, 1, 2].map((i) => p[i] - RIGHT[i] * a - UP[i] * b));
