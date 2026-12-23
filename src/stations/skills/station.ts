import type { CameraKey, Station, V3 } from "@/engine/contract";
import { JOURNEY, passes } from "./plan";
import { COURSES } from "./courses";
import { PITCH, YAW, lookAt } from "./view.mjs";

type Shot = readonly [right: number, up: number, width: number, height: number, horizon: number, near: number];
const { marks, path, pace, notes, rolls, seconds } = JOURNEY, FOOT: V3 = [0, 0, 0];
/** The astrolabe's foot lands a units right of the middle of the screen and b units above it; w by h units fit. near moves the
    middle of the picture towards us, for a phone that shows much ground: what is far in front of the middle is cut off. */
const view = (at: number, [a, b, w, h, horizon, near]: Shot): CameraKey => ({ at, look: lookAt(FOOT, a, b, near), yaw: YAW, pitch: PITCH, fit: [w * 0.94, h * 0.9], words: "none", horizon });
/** Close to the rings, then back until the whole year scale is in the picture. */
const WIDE = { rings: [-17.4, -14.7, 76, 47.5, 0.57, 0], year: [-16.5, -8.6, 94, 58.75, 0.57, 0] } as const, TALL = { rings: [-8, 6.2, 46, 99.6, 0.33, 0], year: [0, 15.8, 53, 114.7, 0.33, 48] } as const;
const keys = (v: Record<"rings" | "year", Shot>) => [view(0.1, v.rings), view(marks.gate, v.rings), view(marks.first - 0.03, v.year), view(0.915, v.year)];

const skills: Station = {
  slug: "skills", order: 7, title: "Skills and courses", time: [0.8, 0.92],
  oneLine: "What I work with, and which project used it.",
  path, pace, notes, rolls, seconds,
  // The stars draw their trails around the astrolabe. As it gets light they become single stars again, and fewer.
  formation: "trails", formations: [{ name: "trails", from: 0, to: marks.lands }, { name: "sky", from: marks.asked, to: marks.first }],
  camera: keys(WIDE),
  // This list says what the site itself is made with. The rings show it as "This site".
  room: "open", skills: ["Next.js", "Three.js", "Lenis", "Web Audio", "Claude Code"], claims: [],
  poster: "/posters/skills", posterAt: passes(COURSES[Math.floor(COURSES.length / 2)].at),
  tall: { camera: keys(TALL) },
};
export default skills;
