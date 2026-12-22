import type { Station, V3 } from "@/engine/contract";
import { Track } from "@/engine/track";
import { onArc, rests } from "./plan";

/** The theme: his name in German note names, A Es H, then home to D. */
const TUNE = ["A4", "Eb5", "B4", "D5", "D4", "E4", "A4", "D5"];

function fall(from: V3, on: V3[], then: V3[]) {
  const track = new Track(from).fall(on[0], 1.3, { voice: "stone", note: TUNE[0], force: 1 });
  for (let i = 1; i < 8; i++) track.hop(on[i], 3.4, { voice: "stone", note: TUNE[i], force: 0.8 });
  return track.hop(then[0], 3).roll(then.slice(1), { seconds: 2.4 }).done();
}
/** From the last step the marble jumps to the lip of the great arc and rolls to the bottom of it. */
const wide = fall([17.5, 43.6, -1.7], rests("wide"), [184, 205, 230, 250, 270].map((a) => onArc("wide", a)));
const tall = fall([18.8, 47.6, -1.7], rests("tall"), [184, 205, 230, 250, 270].map((a) => onArc("tall", a)));

const opening: Station = {
  slug: "opening", order: 1, title: "I build instruments", time: [0, 0.12],
  oneLine: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.",
  path: wide.path, pace: wide.pace, notes: wide.notes, formation: "sky", formations: [{ name: "sky", from: 0, to: 0.01 }],
  camera: [
    { at: 0, look: [49, 11.8, 0], yaw: 15, pitch: 8, fit: [100, 60], words: "none", horizon: 0.6 },
    { at: 1, look: [49, 11.8, 0], yaw: 15, pitch: 8, fit: [100, 60], words: "none", horizon: 0.6 },
  ],
  room: "open", skills: [], claims: [{ text: "Every star is a research paper:", factId: "indence.papers.findable" }], poster: "/posters/opening", posterAt: 0,
  tall: {
    path: tall.path, pace: tall.pace, notes: tall.notes,
    camera: [
      { at: 0, look: [22.2, 22, 0], yaw: 15, pitch: 8, fit: [47, 50], words: "left", horizon: 0.485 },
      { at: 1, look: [22.2, 22, 0], yaw: 15, pitch: 8, fit: [47, 50], words: "left", horizon: 0.485 },
    ],
  },
};
export default opening;
