import type { CameraKey, Station, V3 } from "@/engine/contract";
import { JOURNEY } from "./plan";
import { PITCH, YAW, lookAt } from "./pulse.mjs";

const { marks, path, pace, notes, rolls, seconds } = JOURNEY;
/** Point p lands a units right of the middle of the screen and b units above it; w by h units fit. */
const view = (at: number, p: V3, a: number, b: number, w: number, h: number, horizon: number): CameraKey =>
  ({ at, look: lookAt(p, a, b), yaw: YAW, pitch: PITCH, fit: [w * 0.94, h * 0.9], words: "none", horizon });
/** The middle of the dial's foot. */
const FOOT: V3 = [0, 0, 0];
/** The camera is there before the marble lands and stands still for everything that happens. */
const still = (until: number, ...v: [number, number, number, number, number]) => [view(0.1, FOOT, ...v), view(until, FOOT, ...v)];

const drowsiness: Station = {
  slug: "drowsiness", order: 5, title: "The broken dial", time: [0.62, 0.7],
  oneLine: "An instrument that always gives the same reading isn’t measuring anything.",
  path, pace, notes, rolls, seconds,
  // The grains draw a heartbeat. Once the visitor has played with it, they go back to being stars.
  formation: "pulse", formations: [{ name: "pulse", from: 0, to: marks.lands }, { name: "sky", from: marks.asked + 0.004, to: marks.claimed }],
  camera: still(0.92, -13.4, -10.8, 70, 43.75, 0.57),
  room: "open", skills: ["Python", "Deep learning"],
  claims: [
    { text: "Accuracy that looked great:", factId: "drowsiness.accuracy" }, { text: "Tests, one window each:", factId: "drowsiness.tested" },
    { text: "Of them awake:", factId: "drowsiness.awake" }, { text: "Awake ones it recognised:", factId: "drowsiness.awakeFound" },
    { text: "What always saying drowsy scores:", factId: "drowsiness.alwaysSayDrowsy" }, { text: "The fair score:", factId: "drowsiness.balancedAccuracy" },
  ],
  poster: "/posters/drowsiness", posterAt: (marks.counts + marks.counted) / 2,
  // On a phone it goes with the marble at the end, past the sleeping needle.
  tall: { camera: [...still(marks.counted, 1.2, 8.6, 39, 84.4, 0.34), view(0.92, FOOT, -13.5, 8.6, 39, 84.4, 0.34)] },
};
export default drowsiness;
