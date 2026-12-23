// The last formation of the night: every paper becomes a grain of pigment on the heap of its colour family.
import { heaps, slope } from "./heaps.mjs";

export default function bake({ count, papers, layout, random, normal }) {
  const all = [0, 0, 0, 0, 0], out = new Float32Array(count * 4);
  for (const f of papers.family) all[f]++;
  const list = heaps(all, layout);
  for (let i = 0; i < count; i++) {
    const { x, z, r, h } = list[papers.family[i]], a = random() * 2 * Math.PI;
    // Most lie on the slope, some have rolled off onto the ground.
    const rolled = random() < 0.13, q = rolled ? 1 + Math.abs(normal()) * 0.15 : Math.sqrt(random()) * 1.02;
    out.set([x + Math.cos(a) * q * r, Math.max(0.05, slope(q) * h + 0.02 + random() * 0.14), z + Math.sin(a) * q * r, 0], i * 4);
  }
  return { heaps: out };
}
