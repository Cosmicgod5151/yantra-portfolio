import type { Station, V3 } from "@/engine/contract";
import { Track } from "@/engine/track";

export const LETTERS = "ASHIRWAD";
export const STEP = { width: 6.4, depth: 7, top: (i: number) => 26 - i * 2.1 };
/** The theme: his name in German note names, A Es H, then home to D. */
const TUNE = ["A4", "Eb5", "B4", "D5", "D4", "E4", "A4", "D5"];
export const stepAt = (i: number): V3 => [i * STEP.width, STEP.top(i) + 0.62, 0];

const track = new Track([8, 44, 0]).fall(stepAt(0), 1.3, { voice: "stone", note: TUNE[0], force: 1 });
for (let i = 1; i < 8; i++) track.hop(stepAt(i), 3.4, { voice: "stone", note: TUNE[i], force: 0.8 });
track.hop([54, 9, 0], 3).roll([[58, 3, 0], [64, 0.8, 0], [72, 0.7, 0]], { seconds: 2.4 });
const { path, pace, notes, rolls, seconds } = track.done();

const opening: Station = {
  slug: "opening", order: 1, title: "I build instruments", time: [0, 0.12],
  oneLine: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.",
  path, pace, notes, rolls, seconds, formation: "sky", formations: [{ name: "sky", from: 0, to: 0.01 }],
  camera: [
    { at: 0, look: [30, 15, 0], yaw: 14, pitch: 7, fit: [66, 40], words: "none", horizon: 0.8 },
    { at: 1, look: [44, 12, 0], yaw: 10, pitch: 7, fit: [66, 40], words: "none", horizon: 0.8 },
  ],
  room: "open", skills: [], claims: [{ text: "Every star is a research paper:", factId: "indence.papers.findable" }], poster: "/posters/opening", posterAt: 0,
};
export default opening;
