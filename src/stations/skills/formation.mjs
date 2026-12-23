// The last of the night: the stars draw their trails around the astrolabe's middle, as in a photograph
// that was left open for an hour. Later they go back to being single stars and the morning thins them out.
import { HIGH, NEAR, RIGHT, UP } from "./view.mjs";

/** How far behind the astrolabe the trails lie. */
const BACK = 34;

export default function bake({ count, layout, random, normal }) {
  const out = new Float32Array(count * 4), tall = layout === "tall", far = tall ? 52 : 74;
  // Every trail turns by about the same angle, because the whole sky turns at once.
  const trails = Array.from({ length: tall ? 70 : 110 }, () => ({ r: 17.5 + (far - 17.5) * random() ** 0.8, from: random() * 2 * Math.PI, turn: 0.3 + 0.16 * random() }));
  const share = [0];
  for (const t of trails) share.push(share[share.length - 1] + t.r * t.turn);
  const all = share[share.length - 1];
  for (let i = 0; i < count; i++) {
    if (random() < 0.36) { out[i * 4 + 3] = 1; continue; }
    const at = random() * all, k = share.findIndex((s) => s > at) - 1, { r, from, turn } = trails[k], a = from + ((at - share[k]) / (r * turn)) * turn;
    const x = Math.cos(a) * r + normal() * 0.04, y = Math.sin(a) * r + normal() * 0.04;
    // Nothing below the horizon: those stay stars.
    if (y < (tall ? 2 : -4)) { out[i * 4 + 3] = 1; continue; }
    out.set([0, 1, 2].map((c) => (c === 1 ? HIGH : 0) + RIGHT[c] * x + UP[c] * y - NEAR[c] * BACK), i * 4);
  }
  return { trails: out };
}
