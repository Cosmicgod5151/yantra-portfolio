import type { Station, V3 } from "@/engine/contract";
import { RADIUS, Track } from "@/engine/track";
import { ARC, PLOTS, landing, type Plot } from "./plan";

/** The theme: his name in German note names, A Es H, then home to D. */
const TUNE = ["A4", "Eb5", "B4", "D5", "D4", "E4", "A4", "D5"];

const on = (p: Plot): V3 => { const [x, y, z] = landing(p); return [x, y + RADIUS, z]; };
/** The star falls on the first letter and hops down the rest. */
function descend(plots: Plot[], from: V3) {
  const track = new Track(from).fall(on(plots[0]), 1.3, { voice: "stone", note: TUNE[0], force: 1 });
  for (let i = 1; i < 8; i++) track.hop(on(plots[i]), 3, { voice: "stone", note: TUNE[i], force: 0.8 });
  return track;
}
/** Then it drops into the great arc. */
const { x, y, z, r, thick } = ARC.wide, inside = r - thick - RADIUS;
const ring = (degrees: number): V3 => { const a = (degrees * Math.PI) / 180; return [x + Math.cos(a) * inside, y + Math.sin(a) * inside, z]; };
const { path, pace, notes } = descend(PLOTS.wide, [11.6, 35.1, -2.1]).hop(ring(196), 3, { voice: "stone", step: 0, force: 0.7 })
  .roll([215, 235, 255, 270].map(ring), { seconds: 1.6 }).done();
const tall = descend(PLOTS.tall, [-3.4, 32.8, -38.1]).hop([48, RADIUS, 0], 2, { voice: "stone", step: 0, force: 0.7 }).roll([[56, RADIUS, 0], [64, RADIUS, 0]], { seconds: 1.4, enter: 6 }).done();

const opening: Station = {
  slug: "opening", order: 1, title: "I build instruments", time: [0, 0.12],
  oneLine: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.",
  path, pace, notes, formation: "sky", formations: [{ name: "sky", from: 0, to: 0.01 }],
  camera: [
    { at: 0, look: [49, 12.6, 0], yaw: 25, pitch: 17, fit: [84, 48.5], words: "none", horizon: 0.595 },
  ],
  room: "open", skills: [], claims: [{ text: "Every star is a research paper:", factId: "indence.papers.findable" }], poster: "/posters/opening", posterAt: 0,
  tall: {
    path: tall.path, pace: tall.pace, notes: tall.notes,
    camera: [{ at: 0, look: [19.2, 22.3, 0], yaw: 25, pitch: 17, fit: [38, 42.5], horizon: 0.339 }],
  },
};
export default opening;
