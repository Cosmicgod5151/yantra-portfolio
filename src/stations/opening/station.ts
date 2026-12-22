import type { CameraKey, Layout, Station } from "@/engine/contract";
import { RADIUS, Track } from "@/engine/track";
import { FRAME, behind, landing } from "./plan";

/** The theme: his name in German note names, A Es H, then home to D. */
const TUNE = ["A4", "Eb5", "B4", "D5", "D4", "E4", "A4", "D5"];

function run(layout: Layout) {
  const on = (i: number) => landing(layout, i, RADIUS), [x, y] = layout === "wide" ? [9.6, 37.2] : [7.4, 34.6], star = behind(layout, x, y, -on(0)[2]);
  const track = new Track([star.x, star.y, star.z]).fall(on(0), 1.3, { voice: "stone", note: TUNE[0], force: 1 });
  for (let i = 1; i < 8; i++) track.hop(on(i), 3.4, { voice: "stone", note: TUNE[i], force: 0.8 });
  const { path, pace, notes } = track.hop([on(7)[0] + 6, 4, -20], 3).done();
  const { yaw, pitch, fit, ground, cover } = FRAME[layout];
  const view: Omit<CameraKey, "at"> = { look: [0, 0, 0], yaw, pitch, fit, words: "below", ground, square: 1, cover };
  const camera: CameraKey[] = [{ at: 0, ...view }, { at: 1, ...view }];
  return { path, pace, notes, camera };
}

const opening: Station = {
  slug: "opening", order: 1, title: "I build instruments", time: [0, 0.12],
  oneLine: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.",
  ...run("wide"), tall: run("tall"),
  formation: "sky", formations: [{ name: "sky", from: 0, to: 0.01 }],
  room: "open", skills: [], claims: [{ text: "Every star is a research paper:", factId: "indence.papers.findable" }], poster: "/posters/opening", posterAt: 0,
};
export default opening;
