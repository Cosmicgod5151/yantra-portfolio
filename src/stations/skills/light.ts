// The light of this hour. While the marble passes the courses, the sun goes round quickly, so that the shadow
// of the astrolabe's pointer passes them too. Before and after, it is where it is in the rest of the night.
import * as THREE from "three";
import { lerp, smooth } from "@/engine/math";
import { lamp } from "@/engine/toon";
import { world } from "@/engine/world";
import { COURSES } from "./courses";
import { JOURNEY, SCALE, TABLET, TIP, passes } from "./plan";
import { live } from "./turning";
import { YAW } from "./view.mjs";

const { marks } = JOURNEY, yaw = (YAW * Math.PI) / 180, half = (SCALE.half * Math.PI) / 180;
/** So high that the pointer's shadow ends on the tablets. */
const HEIGHT = Math.atan2(TIP - 2, TABLET.r + 1.9);

/** Where the course between two whole numbers stands. */
const between = (i: number) => { const a = Math.max(0, Math.min(COURSES.length - 1, i)), k = Math.floor(a); return lerp(COURSES[k].at, COURSES[Math.min(COURSES.length - 1, k + 1)].at, a - k); };
/** The angle on the scale the marble has reached, and how far the light belongs to the scale: 0 to 1. */
export function reading(u: number) {
  const { first, last } = marks, at = lerp(-half, half, Math.max(0, Math.min(1, (u - first) / (last - first))));
  return { at: lerp(at, between(live.course), live.taken), own: smooth(marks.down, first, u) * (1 - smooth(last + 0.012, 0.995, u)) };
}
/** The course the shadow is on. */
export const nearest = (at: number) => COURSES.reduce((best, c, i) => (Math.abs(c.at - at) < Math.abs(COURSES[best].at - at) ? i : best), 0);
export const FIRST = passes(COURSES[0].at), LAST = passes(COURSES[COURSES.length - 1].at);

function turn(light: THREE.Vector3) {
  const place = world.place;
  if (place?.segment.station.slug !== "skills") return;
  const { at, own } = reading(place.u);
  if (own <= 0) return;
  // The way the shadow falls, measured from straight towards us, now and as it should be.
  const falls = Math.atan2(-light.x, -light.z) - yaw, around = lerp(falls, at, own) + yaw, up = lerp(Math.asin(light.y), HEIGHT, own);
  light.set(-Math.sin(around) * Math.cos(up), Math.sin(up), -Math.cos(around) * Math.cos(up));
}

let other: typeof lamp.hold = null;
const both = (light: THREE.Vector3) => { other?.(light); turn(light); };
/** There is one lamp for the whole world and the last station holds it too, so whatever is there is kept and used first. */
export function shine() { if (lamp.hold !== both) { other = lamp.hold; lamp.hold = both; } }
export function letGo() { if (lamp.hold === both) lamp.hold = other; other = null; }
