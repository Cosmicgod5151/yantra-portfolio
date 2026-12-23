// The grains draw a heartbeat. A third of them stay in the sky as stars.
import { LINE, RIGHT, beat } from "./pulse.mjs";

/** How far the line runs to either side of its middle, in units. Its beats can be drawn together, so it is longer than any screen. */
const FAR = 92;

export default function bake({ count, layout, random, normal }) {
  const { at, beat: long, high } = LINE[layout], out = new Float32Array(count * 4);
  // Steps of even length along the drawn line, so the steep parts get their share of sand.
  const n = 4000, step = [0], y = [beat(0)];
  for (let i = 1; i <= n; i++) { y.push(beat(i / n)); step.push(step[i - 1] + Math.hypot(long / n, (y[i] - y[i - 1]) * high)); }
  const all = step[n];
  for (let i = 0, k = 0; i < count; i++) {
    if (random() < 0.33) { out[i * 4 + 3] = 1; continue; }
    const s = random() * all;
    for (k = 0; step[k + 1] < s; k += 1);
    const which = Math.floor((random() * 2 - 1) * (FAR / long)), t = (k + random()) / n, loose = random() < 0.07 ? 0.5 : 0.085;
    const x = (which + t - 0.43) * long + normal() * loose, up = y[k] * high + normal() * loose;
    out.set([at[0] + RIGHT[0] * x, at[1] + up, at[2] + RIGHT[2] * x, 0], i * 4);
  }
  return { pulse: out };
}
