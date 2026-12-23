// Where everything at the great arc stands. Plain numbers, shared by the grains, the track, the stone and the words.
/** @typedef {[number, number, number]} V3 */
/** @typedef {"wide" | "tall"} Layout */

const DEG = Math.PI / 180;

/** The one viewpoint of the whole world, and its lens. */
export const YAW = 25, PITCH = 17, FOV = 11;
const cy = Math.cos(YAW * DEG), sy = Math.sin(YAW * DEG), cp = Math.cos(PITCH * DEG), sp = Math.sin(PITCH * DEG);
/** Which way is right, up and towards us on screen. @type {{ right: V3, up: V3, back: V3 }} */
export const SCREEN = { right: [cy, 0, -sy], up: [-sy * sp, cp, -cy * sp], back: [sy * cp, sp, cy * cp] };

/** The ground, and the middle of the arc from left to right. */
export const FLOOR = -22, X = 86;

/** The great arc: part of a circle. Its left end is a low lip where the marble gets on, then it climbs far to the right. */
export const ARC = { x: X, inner: 27, thick: 3.2, depth: 6, from: -33, to: 75, foot: 3 };
/** The middle of its circle. */
export const HUB = FLOOR + ARC.foot + ARC.thick + ARC.inner;
/** Degrees from straight down for a score from 0 to 1. The whole arc is a scale from 0 to 100%. @param {number} score */
export const angle = (score) => ARC.from + (ARC.to - ARC.from) * score;
/** A point on the arc: degrees from straight down, how far in from its surface, and depth. @param {number} degrees @returns {V3} */
export const onArc = (degrees, inside = 0, z = 0) => [ARC.x + Math.sin(degrees * DEG) * (ARC.inner - inside), HUB - Math.cos(degrees * DEG) * (ARC.inner - inside), z];

/** The building the marble lands on: its flat top is level with the arc's lip. */
export const LANDING = (() => { const [right, top] = onArc(ARC.from); return { left: right - 5, right, top, depth: 6.6 }; })();

/** The way in, along the marble's middle. @type {V3[]} */
export const WAY_IN = [[0, 0, 0], [16, -2.2, 0], [32, -6.4, 0], [48, -10, 0]];
/** The way out: the marble rolls off the front of the arc, drops into a channel on a low wall and follows it to the edge of the terrace. */
export const OUT = { from: X + 9.2, z: 6.6, to: X + 45, y: FLOOR + 3 };

/** Where the peg stands when the best score is this: right in front of the marble. Degrees. @param {number} score */
export const pegAt = (score) => angle(score) + 1.25 / ((ARC.inner - 0.95) * DEG);

/** The aircraft: where its middle is and how it flies. Degrees. */
export const FLIGHT = { bank: 36, climb: 22, turn: 10, scale: 1.15, at: /** @type {V3} */ ([X - 0.6, FLOOR + 35, 0]) };

/** What the camera looks at while the marble is on the arc, and how much must fit. */
export const VIEW = {
  wide: { look: /** @type {V3} */ ([X + 3.9, FLOOR + 23.4, 0]), fit: /** @type {[number, number]} */ ([47, 55]) },
  tall: { look: /** @type {V3} */ ([X + 2.8, FLOOR + 23, 0]), fit: /** @type {[number, number]} */ ([52, 54]) },
};
/** While the marble arrives it looks further left, so the end of the aqueduct is in the picture. */
export const ARRIVAL = {
  wide: { look: /** @type {V3} */ ([X - 4.4, FLOOR + 23.4, 0]), fit: VIEW.wide.fit },
  tall: { look: /** @type {V3} */ ([X - 3.8, FLOOR + 23, 0]), fit: /** @type {[number, number]} */ ([56, 54]) },
};
/** Then it looks down at the heaps, with the arc behind them. */
export const HEAP_VIEW = {
  wide: { look: /** @type {V3} */ ([X + 9.6, FLOOR + 10.4, 10]), fit: /** @type {[number, number]} */ ([50, 43]) },
  tall: { look: /** @type {V3} */ ([X + 7, FLOOR + 10.6, 10]), fit: /** @type {[number, number]} */ ([51, 43]) },
};
/** How far away the camera stands on an ordinary laptop and phone. @param {Layout} layout */
export function eyeOf(layout) {
  const { look, fit } = VIEW[layout], t = 2 * Math.tan((FOV * DEG) / 2), [aspect, w, h] = layout === "tall" ? [390 / 844, 0.96, 0.5] : [1.6, 0.54, 0.9];
  const far = Math.max(fit[1] / (t * h), fit[0] / (t * aspect * w));
  return /** @type {V3} */ (look.map((v, i) => v + SCREEN.back[i] * far));
}

/** The two heaps on the ground in front: one grain for every training example. Both have the same slope and are equally full. */
export const HEAPS = {
  cracks: { count: 9592, x: X + 2, z: 24, r: 13.5 },
  scratches: { count: 180, x: X + 25, z: 24, r: 13.5 * Math.sqrt(180 / 9592) },
};
/** Height of a heap for a radius of 1. */
export const STEEP = 0.6;
