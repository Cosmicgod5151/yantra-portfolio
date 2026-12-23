import type { Station, V3 } from "@/engine/contract";
import { GIVE, RADIUS, Track } from "@/engine/track";
import { ARC, CATCH, GIVE_WAY, PLOTS, SETTLE, landing, type Plot } from "./plan";

/** The theme: his name in German note names, A Es H, then home to D. */
export const TUNE = ["A4", "Eb5", "B4", "D5", "D4", "E4", "A4", "D5"];

/** How hard the marble lands on each letter. Uneven on purpose: this way they sound even. */
const FORCE = [1, 0.78, 0.95, 0.78, 0.8, 0.78, 0.78, 0.78];
/** One second from note to note, and half as much again before the second half of the name. */
const BEAT = 1;
const on = (p: Plot): V3 => { const [x, y, z] = landing(p); return [x, y + RADIUS, z]; };
/** The star falls on the first letter and hops down the rest. Each letter gives way and sends it on. */
function descend(plots: Plot[], from: V3) {
  const track = new Track(from).fall(on(plots[0]), 0.6).land({ voice: "stone", note: TUNE[0], force: FORCE[0] }, GIVE_WAY);
  for (let i = 1; i < 8; i++) track.leap(on(plots[i]), BEAT * (i === 4 ? 1.5 : 1) - GIVE).land({ voice: "stone", note: TUNE[i], force: FORCE[i] }, GIVE_WAY);
  return track;
}
/**
 * The great arc: it lands on the near horn like a ninth step, tips over the lip, swings down and up,
 * tips over the far horn and drops into the channel that leads to the well.
 */
function swing(track: Track, { x, y, z, r, thick }: typeof ARC.wide, { x: cx, y: cy, z: cz }: typeof CATCH.wide, beats: number) {
  const lip = r - thick, at = (middle: number, far: number, degrees: number, depth: number): V3 => { const a = (degrees * Math.PI) / 180; return [middle + Math.cos(a) * far, y + Math.sin(a) * far, depth]; };
  // It drifts towards us as it crosses, so the far horn never hides it.
  const ring = (d: number) => at(x, lip - RADIUS, d, z + (cz - z) * Math.min(1, Math.max(0, (d - 200) / 130)));
  const over = [...[90, 60, 30].map((d) => at(x - lip, RADIUS, d, z)), ...Array.from({ length: 13 }, (_, i) => ring(180 + i * 15)), ...[150, 120, 90].map((d) => at(x + lip, RADIUS, d, cz)), [x + r, y + RADIUS, cz] as V3];
  return track.leap([x - lip - 0.9, y + RADIUS, z], BEAT * beats - GIVE).land({ voice: "brass", step: 0, force: 0.75 }, SETTLE)
    .roll(over, { enter: 5, leave: 5, pull: 1 / 1.4 })
    .hop([cx + 0.6, cy + 0.15, cz], 0).land({ voice: "wood", step: 0, force: 0.7 }, SETTLE)
    .roll([[cx + 3, cy, cz], [cx + 12, cy - 0.3, cz]], { seconds: 1.5, enter: 9, leave: 4 });
}
const wide = swing(descend(PLOTS.wide, [11.6, 35.1, -2.1]), ARC.wide, CATCH.wide, 1).done();
const tall = swing(descend(PLOTS.tall, [-3.4, 32.8, -38.1]), ARC.near, CATCH.near, 1.5).done();

const opening: Station = {
  slug: "opening", order: 1, title: "I build instruments", time: [0, 0.12],
  oneLine: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.",
  ...wide, star: [0, wide.notes[0].at], formation: "sky", formations: [{ name: "sky", from: 0, to: 0 }],
  camera: [
    { at: 0, look: [52.4, 12.6, 0], yaw: 25, pitch: 17, fit: [91, 52], words: "none", horizon: 0.595 },
    { at: 0.4, look: [53.2, 12.4, 0], yaw: 25, pitch: 17, fit: [90, 51.5], words: "none", horizon: 0.595 },
    // It arrives before the great swing and then stands still, so the swing is the only thing that moves.
    { at: 0.65, look: [82, 10.6, -10], yaw: 25, pitch: 17, fit: [60, 36], words: "none", horizon: 0.56 },
    { at: 0.86, look: [82, 10.6, -10], yaw: 25, pitch: 17, fit: [60, 36], words: "none", horizon: 0.56 },
  ],
  room: "open", skills: [], claims: [{ text: "Every star is a research paper:", factId: "indence.papers.findable" }], poster: "/posters/opening", posterAt: 0,
  tall: {
    ...tall, star: [0, tall.notes[0].at],
    camera: [
      { at: 0, look: [20.6, 22.6, 0], yaw: 25, pitch: 17, fit: [40.8, 45], horizon: 0.285 },
      { at: 0.42, look: [20.6, 22.6, 0], yaw: 25, pitch: 17, fit: [40.8, 45], horizon: 0.285 },
      { at: 0.66, look: [61, 9, -10], yaw: 25, pitch: 17, fit: [40, 40], words: "none", horizon: 0.36 },
      { at: 0.86, look: [61, 9, -10], yaw: 25, pitch: 17, fit: [40, 40], words: "none", horizon: 0.36 },
    ],
  },
};
export default opening;
