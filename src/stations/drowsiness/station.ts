import type { CameraKey, Station, V3 } from "@/engine/contract";
import { JOURNEY } from "./plan";
import { PITCH, YAW, lookAt } from "./pulse.mjs";

const { marks, path, pace, notes, rolls, seconds } = JOURNEY;
/** Point p lands a units right of the middle of the screen and b units above it; w by h units fit. */
const view = (at: number, p: V3, a: number, b: number, w: number, h: number, horizon: number): CameraKey =>
  ({ at, look: lookAt(p, a, b), yaw: YAW, pitch: PITCH, fit: [w * 0.94, h * 0.9], words: "none", horizon });
/** The middle of the dial's foot. */
const FOOT: V3 = [0, 0, 0];
/** The camera is there before the marble lands, and stands still for everything that happens. */
export const WIDE = [-13.2, -11.2, 70, 43.75] as const, TALL = [1.4, 8.4, 39.6, 85.7] as const;
const wide = (at: number) => view(at, FOOT, ...WIDE, 0.57), tall = (at: number) => view(at, FOOT, ...TALL, 0.34);
/** On a phone the dial comes down to the middle of the screen while no words stand there. */
const LOWER = 7, middle = (at: number) => view(at, FOOT, TALL[0], TALL[1] - LOWER, TALL[2], TALL[3], 0.34 + LOWER / TALL[3]);

const drowsiness: Station = {
  slug: "drowsiness", order: 5, title: "The broken dial", time: [0.62, 0.7],
  oneLine: "An instrument that always gives the same reading isn’t measuring anything.",
  path, pace, notes, rolls, seconds,
  // The grains draw a heartbeat. Once the visitor has played with it, they go back to being stars.
  formation: "pulse", formations: [{ name: "pulse", from: 0, to: marks.lands }, { name: "sky", from: marks.asked + 0.004, to: marks.claimed }],
  camera: [wide(0.1), wide(0.92)],
  room: "open", skills: ["Python", "Deep learning"],
  claims: [
    { text: "Accuracy that looked great:", factId: "drowsiness.accuracy" }, { text: "Tests, one window each:", factId: "drowsiness.tested" },
    { text: "Of them awake:", factId: "drowsiness.awake" }, { text: "Awake ones it recognised:", factId: "drowsiness.awakeFound" },
    { text: "What always saying drowsy scores:", factId: "drowsiness.alwaysSayDrowsy" }, { text: "The fair score:", factId: "drowsiness.balancedAccuracy" },
  ],
  poster: "/posters/drowsiness", posterAt: (marks.counts + marks.counted) / 2,
  tall: { camera: [middle(0.1), middle((marks.lands + marks.asks) / 2 + 0.02), tall(marks.asks), tall(marks.claimed), middle(marks.wakes), middle(marks.counts - 0.03), tall(marks.counts), tall(0.92)] },
};
export default drowsiness;
