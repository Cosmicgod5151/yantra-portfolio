// Two wheels of sand behind the pointers. A sector that is full in one is empty in the other.
import { PIVOTS, WHEEL, from } from "./view.mjs";

export default function bake({ count, random, normal }) {
  const { inner, outer, sectors } = WHEEL, out = new Float32Array(count * 4), one = (2 * Math.PI) / sectors;
  for (let i = 0; i < count; i++) {
    if (random() < 0.4) { out[i * 4 + 3] = 1; continue; }
    const which = random() < 0.5 ? 0 : 1, sector = Math.floor(random() * (sectors / 2)) * 2 + which;
    // A thin rim holds each wheel together.
    const rim = random() < 0.24, a = rim ? random() * 2 * Math.PI : (sector + random()) * one, loose = random() < 0.04 ? 0.5 : 0.02;
    const r = rim ? (random() < 0.42 ? inner : outer) : Math.sqrt(inner * inner + random() * (outer * outer - inner * inner));
    out.set([...from(PIVOTS[which], Math.cos(a) * r + normal() * loose, Math.sin(a) * r + normal() * loose, -9), 0], i * 4);
  }
  return { wheels: out };
}
