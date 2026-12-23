import type { CameraKey, Station } from "@/engine/contract";
import { JOURNEY } from "./plan";
import { PITCH, YAW, from } from "./view.mjs";

const { marks, path, pace, notes, rolls, seconds } = JOURNEY;
/** The ground between the towers lands a units right of the middle of the screen and b units above it; w by h units fit. */
const view = (at: number, a: number, b: number, w: number, h: number, horizon: number): CameraKey =>
  ({ at, look: from([0, 0, 0], -a, -b), yaw: YAW, pitch: PITCH, fit: [w * 0.94, h * 0.9], words: "none", horizon });
/** The camera is there before the marble lands, and stands still. */
const still = (...v: [number, number, number, number, number]) => [view(0.1, ...v), view(0.92, ...v)];

const contradiction: Station = {
  slug: "contradiction", order: 3, title: "When studies disagree", time: [0.42, 0.5],
  oneLine: "A research project on spotting when two medical studies contradict each other.",
  path, pace, notes, rolls, seconds,
  formation: "wheels", formations: [{ name: "wheels", from: 0, to: marks.one, grain: 0.17 }],
  camera: still(-15.6, -10.6, 70, 43.75, 0.57),
  room: "tower", skills: ["NLP", "FAISS", "BioBERT", "PubMedBERT", "SciBERT"],
  claims: [],
  poster: "/posters/contradiction", posterAt: (marks.asks + marks.asked) / 2,
  tall: { camera: still(0.1, 8.7, 39.4, 85.2, 0.34) },
};
export default contradiction;
