import type { Station, V3 } from "@/engine/contract";
import { RADIUS, Track } from "@/engine/track";
import { ARC, CATCH, GIVE_WAY, PLOTS, landing, type Plot } from "./plan";

/** The theme: his name in German note names, A Es H, then home to D. */
export const TUNE = ["A4", "Eb5", "B4", "D5", "D4", "E4", "A4", "D5"];

const on = (p: Plot): V3 => { const [x, y, z] = landing(p); return [x, y + RADIUS, z]; };
/** The star falls on the first letter and hops down the rest. Each letter gives way and sends it on. */
function descend(plots: Plot[], from: V3) {
  const track = new Track(from).fall(on(plots[0]), 1.5).land({ voice: "stone", note: TUNE[0], force: 1 }, GIVE_WAY);
  for (let i = 1; i < 8; i++) track.hop(on(plots[i]), 2.6 + (i === 4 ? 1.2 : 0)).land({ voice: "stone", note: TUNE[i], force: i === 4 ? 0.9 : 0.78 }, GIVE_WAY);
  return track;
}
/** Into the great arc, down and up its far side, off the horn and into the channel that leads to the well. */
function swing(track: Track, { x, y, z, r, thick }: typeof ARC.wide, { x: cx, y: cy }: typeof CATCH.wide) {
  const inside = r - thick - RADIUS, ring = (degrees: number): V3 => { const a = (degrees * Math.PI) / 180; return [x + Math.cos(a) * inside, y + Math.sin(a) * inside, z]; };
  return track.hop(ring(194), 2.4).touch({ voice: "brass", step: 0, force: 0.75 })
    .roll([208, 226, 248, 270, 292, 314, 334, 350, 358].map(ring), { seconds: 1.75, enter: 13, leave: 9 })
    .hop([cx + 2, cy, z], 2.6).touch({ voice: "wood", step: 0, force: 0.7 })
    .roll([[cx + 6, cy, z], [cx + 12, cy - 0.3, z]], { seconds: 1.5, enter: 9, leave: 4 });
}
const wide = swing(descend(PLOTS.wide, [11.6, 35.1, -2.1]), ARC.wide, CATCH.wide).done();
const tall = swing(descend(PLOTS.tall, [-3.4, 32.8, -38.1]).hop([32, RADIUS, -10], 2).touch({ voice: "stone", step: -3, force: 0.6 }), ARC.near, CATCH.near).done();

const opening: Station = {
  slug: "opening", order: 1, title: "I build instruments", time: [0, 0.12],
  oneLine: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.",
  ...wide, star: [0, wide.notes[0].at], formation: "sky", formations: [{ name: "sky", from: 0, to: 0 }],
  camera: [
    { at: 0, look: [52.4, 12.6, 0], yaw: 25, pitch: 17, fit: [91, 52], words: "none", horizon: 0.595 },
    { at: 0.56, look: [53.2, 12.4, 0], yaw: 25, pitch: 17, fit: [90, 51.5], words: "none", horizon: 0.595 },
    { at: 0.86, look: [90, 8.4, -10], yaw: 25, pitch: 17, fit: [56, 33], words: "none", horizon: 0.55 },
  ],
  room: "open", skills: [], claims: [{ text: "Every star is a research paper:", factId: "indence.papers.findable" }], poster: "/posters/opening", posterAt: 0,
  tall: {
    ...tall, star: [0, tall.notes[0].at],
    camera: [
      { at: 0, look: [20.6, 22.6, 0], yaw: 25, pitch: 17, fit: [40.8, 45], horizon: 0.285 },
      { at: 0.6, look: [20.6, 22.6, 0], yaw: 25, pitch: 17, fit: [40.8, 45], horizon: 0.285 },
      { at: 0.88, look: [66, 7, -10], yaw: 25, pitch: 17, fit: [38, 38], words: "none", horizon: 0.38 },
    ],
  },
};
export default opening;
