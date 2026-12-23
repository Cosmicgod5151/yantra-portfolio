import type { Station } from "@/engine/contract";
import { FORK, JOURNEY, LAST } from "./plan";

// Both layouts keep the same time, so one set of marks serves both.
const { wide, tall } = JOURNEY, { marks } = wide, [fx, fy, fz] = FORK.wide.at;
/** At the fork, while it rests there, and the last picture. */
const AT = { fork: marks.landed + 0.05, still: marks.leaves, last: marks.up };
const pours = { name: "heaps", from: marks.free, to: marks.up + 0.02 };

const contact: Station = {
  slug: "contact", order: 8, title: "Contact", time: [0.92, 1],
  oneLine: "Tip the ramp: are you hiring, or do you need a website?",
  path: wide.path, pace: wide.pace, notes: wide.notes, rolls: wide.rolls, seconds: wide.seconds,
  formation: "heaps", formations: [{ name: "sky", from: 0, to: 0.2 }, pours],
  camera: [
    { at: AT.fork, look: [fx, fy + 6, fz], yaw: 25, pitch: 17, fit: [46, 32], words: "right", horizon: 0.57 },
    { at: AT.still, look: [fx, fy + 6, fz], yaw: 25, pitch: 17, fit: [46, 32], words: "right", horizon: 0.57 },
    { at: AT.last, look: LAST.wide.look, yaw: 25, pitch: 17, fit: [91, 52], words: "none", horizon: 0.53 },
  ],
  room: "open", skills: [], claims: [{ text: "Each grain is a paper from PubMed Central:", factId: "indence.papers.findable" }],
  poster: "/posters/contact", posterAt: 0.97,
  tall: {
    path: tall.path, pace: tall.pace, notes: tall.notes, rolls: tall.rolls, seconds: tall.seconds,
    camera: [
      { at: AT.fork, look: [fx, fy + 2.6, fz], yaw: 25, pitch: 17, fit: [42, 44], horizon: 0.34 },
      { at: AT.still, look: [fx, fy + 2.6, fz], yaw: 25, pitch: 17, fit: [42, 44], horizon: 0.34 },
      { at: AT.last, look: LAST.tall.look, yaw: 25, pitch: 17, fit: [46, 56], horizon: 0.33 },
    ],
  },
};
export default contact;
