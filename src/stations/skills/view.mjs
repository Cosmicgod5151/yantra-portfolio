// How we see the station, shared by the camera, the plan and the grains. Plain sums.
// @ts-check
/** @typedef {[number, number, number]} V3 */
const rad = Math.PI / 180;
export const YAW = 25, PITCH = 17;
const sy = Math.sin(YAW * rad), cy = Math.cos(YAW * rad), sp = Math.sin(PITCH * rad), cp = Math.cos(PITCH * rad);
/** What the screen's right, its up and the way towards us are in the world. */
export const RIGHT = /** @type {V3} */ ([cy, 0, -sy]), UP = /** @type {V3} */ ([-sy * sp, cp, -cy * sp]), NEAR = /** @type {V3} */ ([sy * cp, sp, cy * cp]);
/** The point to look at so that p lands a units right, b units above and c units behind the middle of the screen. */
export const lookAt = (/** @type {V3} */ p, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => /** @type {V3} */ ([0, 1, 2].map((i) => p[i] - RIGHT[i] * a - UP[i] * b + NEAR[i] * c));
/** The astrolabe faces us squarely. A point as we see it from its foot: right along the ground, up, and towards us along the ground. */
export const turned = (/** @type {number} */ right, /** @type {number} */ up, /** @type {number} */ near) => /** @type {V3} */ ([right * cy + near * sy, up, near * cy - right * sy]);
/** The middle of the astrolabe, above its foot. */
export const HIGH = 18;
