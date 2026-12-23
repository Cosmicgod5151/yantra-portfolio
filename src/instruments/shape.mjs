// Where the grains go when a project has a shape of its own (scripts/trace.mjs makes shape.json from a
// picture, an SVG or a 3D model): two thirds of them draw it in the sky above the instrument, facing us,
// and the rest stay stars.
const RIGHT = [0.906, 0, -0.423], UP = [-0.124, 0.956, -0.265];
/** Below the controls at the top of the screen and above the instrument. */
export const PLACE = { wide: { at: [73, 5, -16], box: [28, 13] }, tall: { at: [73.5, -1, -16], box: [30, 15] } };

export function shapeInSky({ points, per, size }, { count, layout, random, normal }) {
  const { at, box } = PLACE[layout], n = points.length / per, out = new Float32Array(count * 4);
  const s = Math.min(box[0] / size[0], box[1] / size[1]) / 2000;
  for (let i = 0; i < count; i++) {
    if (random() < 0.34) { out[i * 4 + 3] = 1; continue; }
    const k = Math.floor(random() * n) * per, x = points[k] * s + normal() * 0.05, y = points[k + 1] * s + normal() * 0.05;
    // Flat drawings face the camera. Models keep their own three dimensions.
    const p = per === 3 ? [x, y, points[k + 2] * s] : [0, 1, 2].map((c) => RIGHT[c] * x + UP[c] * y);
    out.set([at[0] + p[0], at[1] + p[1], at[2] + p[2], 0], i * 4);
  }
  return out;
}
