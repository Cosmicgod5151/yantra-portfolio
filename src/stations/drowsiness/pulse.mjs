// The heartbeat the grains draw: one line across the night. Shared by formation.mjs, which lays the grains
// along it, and Scene.tsx, which draws the beats closer together or further apart. An illustration, not a recording.
//
// @ts-check
/** @typedef {[number, number, number]} V3 */

export const YAW = 25, PITCH = 17;
const rad = Math.PI / 180, sy = Math.sin(YAW * rad), cy = Math.cos(YAW * rad), sp = Math.sin(PITCH * rad), cp = Math.cos(PITCH * rad);
/** What the screen's right, its up and the way towards us are in the world. */
export const RIGHT = /** @type {V3} */ ([cy, 0, -sy]), UP = /** @type {V3} */ ([-sy * sp, cp, -cy * sp]), NEAR = /** @type {V3} */ ([sy * cp, sp, cy * cp]);
/** A point given the way we see it: right, up and towards us, from the middle of the dial's foot. */
export const seen = (/** @type {number} */ right, /** @type {number} */ up, /** @type {number} */ near) => /** @type {V3} */ ([0, 1, 2].map((i) => RIGHT[i] * right + UP[i] * up + NEAR[i] * near));
/** The point to look at so that p lands a units right and b units above the middle of the screen. */
export const lookAt = (/** @type {V3} */ p, /** @type {number} */ a, /** @type {number} */ b) => /** @type {V3} */ ([0, 1, 2].map((i) => p[i] - RIGHT[i] * a - UP[i] * b));

/** Where the line lies, how long one beat is at a middling pulse, and how high it jumps. */
export const LINE = {
  wide: { at: seen(0, 10.6, -14), beat: 10, high: 5.6 },
  tall: { at: seen(0, -12.2, 50), beat: 9, high: 6 },
};
/** One beat, t from 0 to 1: a small wave, the jump, a second wave. The jump is 1 high. @param {number} t */
export function beat(t) {
  const e = (/** @type {number} */ at, /** @type {number} */ high, /** @type {number} */ wide) => high * Math.exp(-((t - at) ** 2) / (2 * wide * wide));
  return e(0.25, 0.12, 0.026) + e(0.405, -0.15, 0.009) + e(0.43, 1.03, 0.0095) + e(0.455, -0.28, 0.0095) + e(0.67, 0.25, 0.043);
}
