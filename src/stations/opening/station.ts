import type { Station, V3 } from "@/engine/contract";
import { RADIUS, Track } from "@/engine/track";
import { ARC, WIDE, landing, type Plot } from "./plan";

/** The theme: his name in German note names, A Es H, then home to D. */
const TUNE = ["A4", "Eb5", "B4", "D5", "D4", "E4", "A4", "D5"];

/** The star falls on the first letter, hops down the rest and rolls into the arc. */
function run(plots: Plot[], from: V3, arc: { x: number; y: number; z: number; r: number; thick: number }) {
  const on = (p: Plot): V3 => { const [x, y, z] = landing(p); return [x, y + RADIUS, z]; };
  const track = new Track(from).fall(on(plots[0]), 1.3, { voice: "stone", note: TUNE[0], force: 1 });
  for (let i = 1; i < 8; i++) track.hop(on(plots[i]), 3, { voice: "stone", note: TUNE[i], force: 0.8 });
  const inside = arc.r - arc.thick - RADIUS, at = (degrees: number): V3 => { const a = (degrees * Math.PI) / 180; return [arc.x + Math.cos(a) * inside, arc.y + Math.sin(a) * inside, arc.z]; };
  track.hop(at(196), 3, { voice: "stone", step: 0, force: 0.7 }).roll([215, 235, 255, 270].map(at), { seconds: 1.6 });
  return track.done();
}
const { path, pace, notes } = run(WIDE, [11.6, 35.1, -2.1], ARC.wide);

const opening: Station = {
  slug: "opening", order: 1, title: "I build instruments", time: [0, 0.12],
  oneLine: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.",
  path, pace, notes, formation: "sky", formations: [{ name: "sky", from: 0, to: 0.01 }],
  camera: [
    { at: 0, look: [49, 12.6, 0], yaw: 25, pitch: 17, fit: [84, 48.5], words: "none", horizon: 0.595 },
  ],
  room: "open", skills: [], claims: [{ text: "Every star is a research paper:", factId: "indence.papers.findable" }], poster: "/posters/opening", posterAt: 0,
};
export default opening;
