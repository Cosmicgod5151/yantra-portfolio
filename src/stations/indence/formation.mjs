// Where the 17,530 grains go in the well: the map of papers (level 3), a forest plot (level 5), and the
// reflection in the water at the bottom. Grain i is always the same paper.
import { readFileSync } from "node:fs";
import { MAP, PLAN, PLOT, POOL, SEVEN, onRuler, rowAt } from "./plan.mjs";

export default function bake({ count, papers, layout, random, normal, root }) {
  const p = PLAN[layout], data = (f) => JSON.parse(readFileSync(`${root}/public/data/${f}`, "utf8"));
  const map = new Float32Array(count * 4), plot = new Float32Array(count * 4), water = new Float32Array(count * 4);
  const put = (a, i, x, y, z, w = 0) => { a[i * 4] = x; a[i * 4 + 1] = y; a[i * 4 + 2] = z; a[i * 4 + 3] = w; };

  // The map: every paper at its own place in the cloud, turned so the part about breast cancer faces us.
  const [mx, my, mz] = p.stand(3), c = Math.cos(MAP.spin), s = Math.sin(MAP.spin);
  for (let i = 0; i < count; i++) {
    const x = papers.cloud[i * 3], y = papers.cloud[i * 3 + 1], z = papers.cloud[i * 3 + 2];
    put(map, i, mx + MAP.at[0] + (x * c + z * s) * MAP.size, my + MAP.at[1] + y * MAP.size, mz + MAP.at[2] + (z * c - x * s) * MAP.size * MAP.flat);
  }

  // The drawing: 25 real effect sizes. A line of pale sand for each range, a square of golden sand for each result.
  const rows = data("indence-claims.json").passages.slice().sort((a, b) => b.est - a.est), n = rows.length, [px, py, pz] = p.stand(5);
  const pale = [], gold = [], rest = [];
  for (let i = 0; i < count; i++) (papers.family[i] === 0 ? pale : papers.family[i] === 3 ? gold : rest).push(i);
  const share = (list, per) => { for (let k = 0; k < n; k++) for (let j = 0; j < per; j++) list.length && draw(list.shift(), k, per === 100, (j + random()) / per); };
  const draw = (i, k, square, along) => {
    const r = rows[k], y = rowAt(k, n), a = onRuler(r.lo), b = onRuler(r.hi), u = () => random() * 2 - 1;
    const [x, h] = square ? [onRuler(r.est) + u() * 0.24, u() * 0.24] : [a + (b - a) * along, u() * 0.04];
    put(plot, i, px + x, py + y + h, pz + PLOT.z + random() * 0.1);
  };
  share(gold, 100); share(pale, 170);
  // What is left over lies along the foot of the wall, as sand does.
  [...pale, ...gold, ...rest].forEach((i, k) => {
    if (k % 5 < 3) return put(plot, i, 0, 0, 0, 1);
    const x = Math.max(-1, Math.min(1, normal() * 0.42)), high = 0.75 * (1 - x * x) + 0.1;
    put(plot, i, px + x * 8, py + 2.55 + high * random() ** 1.6, pz + 1.2 + (random() - 0.5) * 1.5);
  });

  // The water: the night sky lies in it upside down. Three in ten stay above as stars.
  const wide = (POOL.right - POOL.left) / 2, deep = (POOL.front - POOL.back) / 2, cx = POOL.left + wide, cz = p.face(8) + POOL.back + deep, y = p.pool + 0.06;
  for (let i = 0; i < count; i++) {
    if (random() < 0.3) { put(water, i, 0, 0, 0, 1); continue; }
    // The same chart as the sky, evened out, on the flat of the water.
    const x = papers.sky[i * 2], z = papers.sky[i * 2 + 1], r = Math.hypot(x, z) || 1, k = Math.min(1, r / 0.92) ** 0.8 / r;
    put(water, i, cx + Math.max(-0.985, Math.min(0.985, x * k * 1.25)) * wide, y, cz + Math.max(-0.97, Math.min(0.97, -z * k * 1.25)) * deep);
  }
  const chosen = data("indence-runs.json").answered.candidates.filter((q) => q.chosen);
  chosen.forEach((q, j) => put(water, q.grain, cx + SEVEN[layout][j][0] * wide, y + 0.02, cz + SEVEN[layout][j][1] * deep));
  return { map, plot, water };
}
