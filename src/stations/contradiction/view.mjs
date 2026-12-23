// How the towers are seen, for the camera and for the grains that make a wheel behind each pointer.
//
// @ts-check
/** @typedef {[number, number, number]} V3 */
export const YAW = 25, PITCH = 17;
const rad = Math.PI / 180, sy = Math.sin(YAW * rad), cy = Math.cos(YAW * rad), sp = Math.sin(PITCH * rad), cp = Math.cos(PITCH * rad);
/** What the screen's right, its up and the way towards us are in the world. */
const RIGHT = [cy, 0, -sy], UP = [-sy * sp, cp, -cy * sp], NEAR = [sy * cp, sp, cy * cp];
/** From p, so far to the right, up and towards us as we see it. */
export const from = (/** @type {V3} */ p, /** @type {number} */ right, /** @type {number} */ up, near = 0) => /** @type {V3} */ (p.map((v, i) => v + RIGHT[i] * right + UP[i] * up + NEAR[i] * near));

/** The two pointers turn on these points, one above each tower. */
export const TOWER_X = 9.2, ROOF = 14.2;
export const PIVOTS = /** @type {[V3, V3]} */ ([[-TOWER_X, ROOF + 5.5, -1.2], [TOWER_X, ROOF + 5.5, -1.2]]);
/** Wheels of twelve sectors, like the floor of a Rama Yantra: every other one is full. */
export const WHEEL = { inner: 4.9, outer: 7.3, sectors: 12, gap: 0.045 };
