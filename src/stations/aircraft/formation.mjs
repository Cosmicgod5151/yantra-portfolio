// Where the 17,530 grains go here: first an airliner, then two heaps, one grain for every training example.
import { lay } from "./lay.mjs";
import { FLIGHT, FLOOR, HEAPS, SCREEN, STEEP, eyeOf } from "./plan.mjs";

/** How many grains make the aircraft. The others stay stars. */
const SKIN = 13000;

export default function bake({ count, papers, layout, random }) {
  const main = new Float32Array(count * 4), heaps = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) main[i * 4 + 3] = heaps[i * 4 + 3] = 1;

  // Every place on the skin asks for a colour, and gets a paper of that colour. When a colour runs out, any other will do.
  const byColour = [0, 1, 2, 3, 4].map((f) => Array.from({ length: count }, (_, i) => i).filter((i) => papers.family[i] === f)), late = [];
  const put = (g, i) => main.set([...g.p, 0], i * 4);
  const camera = { eye: eyeOf(layout), ...SCREEN };
  for (const g of lay({ flight: FLIGHT, camera, count: SKIN })) { const i = byColour[g.family].shift(); if (i === undefined) late.push(g); else put(g, i); }
  for (const g of late) put(g, byColour.reduce((a, b) => (b.length > a.length ? b : a)).shift());

  // The heaps: every grain lies where it can be seen, on the side that faces us. Mint for the scratches, all colours for the cracks.
  const pile = ({ x, z, r }, i) => {
    let q, a, hidden;
    do { q = Math.sqrt(random()); a = random() * 2 * Math.PI; hidden = Math.cos(a) * STEEP * SCREEN.back[0] + Math.sin(a) * STEEP * SCREEN.back[2] + SCREEN.back[1] < 0.04; } while (hidden);
    const h = (1 - q) * r * STEEP;
    heaps.set([x + Math.cos(a) * q * r, FLOOR + 0.12 + h, z + Math.sin(a) * q * r, 0], i * 4);
  };
  let cracks = HEAPS.cracks.count, scratches = HEAPS.scratches.count;
  for (let i = 0; i < count; i++) {
    if (papers.family[i] === 4 && scratches) { scratches--; pile(HEAPS.scratches, i); }
    else if (cracks) { cracks--; pile(HEAPS.cracks, i); }
  }
  return { main, heaps };
}
