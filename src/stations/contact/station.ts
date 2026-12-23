import type { Station, V3 } from "@/engine/contract";
import { along } from "@/engine/night";
import { FORK, JOURNEY, LAST } from "./plan";

// Both layouts keep the same time, so one set of marks serves both.
const { wide, tall } = JOURNEY, { marks } = wide, [fx, fy, fz] = FORK.wide.at;
/** The camera is at the fork before the marble lands, and at its last place before the marble lifts off. It stands still for both. */
const AT = { come: 0.1, fork: marks.landed + 0.004, still: marks.leaves, last: marks.free + 0.006 };
/** On the way in it holds on to the marble, so it never leaves the picture. */
const rider: V3 = along(wide.path, wide.pace, AT.come);
const pours = { name: "heaps", from: marks.free, to: marks.up + 0.02 };

const contact: Station = {
  slug: "contact", order: 8, title: "Contact", time: [0.92, 1],
  oneLine: "Tip the ramp: are you hiring, or do you need a website?",
  path: wide.path, pace: wide.pace, notes: wide.notes, rolls: wide.rolls, seconds: wide.seconds,
  formation: "heaps", formations: [{ name: "sky", from: 0, to: 0.2 }, pours],
  camera: [
    { at: AT.come, look: rider, yaw: 25, pitch: 17, fit: [46, 32], words: "right", horizon: 0.57, follow: 0.9 },
    { at: AT.fork, look: [fx, fy + 6, fz], yaw: 25, pitch: 17, fit: [46, 32], words: "right", horizon: 0.57 },
    { at: AT.still, look: [fx, fy + 6, fz], yaw: 25, pitch: 17, fit: [46, 32], words: "right", horizon: 0.57 },
    { at: AT.last, look: LAST.wide.look, yaw: 25, pitch: 17, fit: [91, 52], words: "none", horizon: 0.53 },
  ],
  room: "open", skills: [], claims: [{ text: "Each grain is a paper from PubMed Central:", factId: "indence.papers.findable" }],
  poster: "/posters/contact", posterAt: 0.97,
  tall: {
    path: tall.path, pace: tall.pace, notes: tall.notes, rolls: tall.rolls, seconds: tall.seconds,
    camera: [
      { at: AT.come, look: rider, yaw: 25, pitch: 17, fit: [42, 44], horizon: 0.34, follow: 0.9 },
      { at: AT.fork, look: [fx, fy + 2.6, fz], yaw: 25, pitch: 17, fit: [42, 44], horizon: 0.34 },
      { at: AT.still, look: [fx, fy + 2.6, fz], yaw: 25, pitch: 17, fit: [42, 44], horizon: 0.34 },
      { at: AT.last, look: LAST.tall.look, yaw: 25, pitch: 17, fit: [46, 56], horizon: 0.33 },
    ],
  },
};
export default contact;
