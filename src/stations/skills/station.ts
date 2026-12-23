import type { CameraKey, Station, V3 } from "@/engine/contract";
import { JOURNEY, passes } from "./plan";
import { COURSES } from "./courses";
import { PITCH, YAW, lookAt } from "./view.mjs";

const { marks, path, pace, notes, rolls, seconds } = JOURNEY, FOOT: V3 = [0, 0, 0];
/** The astrolabe's foot lands a units right of the middle of the screen and b units above it; w by h units fit. */
const view = (at: number, [a, b, w, h, horizon]: [number, number, number, number, number]): CameraKey => ({ at, look: lookAt(FOOT, a, b), yaw: YAW, pitch: PITCH, fit: [w * 0.94, h * 0.9], words: "none", horizon });
/** Close to the rings, then back until the whole year scale is in the picture. */
const WIDE = { rings: [-17.2, -13.6, 74, 46.25, 0.57], year: [-16.5, -8.6, 94, 58.75, 0.57] } as const, TALL = { rings: [0, 0.4, 38, 82.2, 0.36], year: [0, 17, 57, 123.4, 0.33] } as const;
const keys = (v: Record<"rings" | "year", readonly [number, number, number, number, number]>) => [view(0.1, [...v.rings]), view(marks.gate, [...v.rings]), view(marks.first - 0.03, [...v.year]), view(0.915, [...v.year])];

const skills: Station = {
  slug: "skills", order: 7, title: "Skills and courses", time: [0.8, 0.92],
  oneLine: "What I work with, and which project used it.",
  path, pace, notes, rolls, seconds,
  // The stars draw their trails around the astrolabe. As it gets light they become single stars again, and fewer.
  formation: "trails", formations: [{ name: "trails", from: 0, to: marks.lands }, { name: "sky", from: marks.asked, to: marks.first }],
  camera: keys(WIDE),
  // This list says what the site itself is made with. The rings show it as "This site".
  room: "open", skills: ["Next.js", "Three.js", "Web Audio", "Claude Code"], claims: [],
  poster: "/posters/skills", posterAt: passes(COURSES[Math.floor(COURSES.length / 2)].at),
  tall: { camera: keys(TALL) },
};
export default skills;
