// The marble turns the light. While it is on the dial, the light always stands opposite it, so the gnomon's shadow
// points at it. This is the world's one light: every other shadow here turns with it.
import type * as THREE from "three";
import { lerp, smooth } from "@/engine/math";
import { lamp } from "@/engine/toon";
import { world } from "@/engine/world";
import { GNOMON, JOURNEY, TREAD, angleOf, keyAt, toward } from "./plan";

const { marks } = JOURNEY, UP = Math.atan2(GNOMON.high, TREAD - 1.1);

function turn(light: THREE.Vector3) {
  const place = world.place;
  if (place?.segment.station.slug !== "arteniq") return;
  const u = place.u, k = smooth(marks.lands - 0.09, marks.lands, u) * (1 - smooth(marks.done, 0.985, u));
  if (!k) return;
  const [x, z] = toward(angleOf(keyAt(u))), around = lerp(Math.atan2(light.x, -light.z), Math.atan2(-x, z), k), up = lerp(Math.asin(light.y), UP, k);
  light.set(Math.sin(around) * Math.cos(up), Math.sin(up), -Math.cos(around) * Math.cos(up));
}

/** The world has one hold on its light, and a neighbour may want it too. Ours is only taken while the marble is here. */
let before: typeof lamp.hold = null;
export function takeLight() {
  const here = world.place?.segment.station.slug === "arteniq";
  if (here && lamp.hold !== turn) { before = lamp.hold; lamp.hold = turn; }
  if (!here && lamp.hold === turn) letGo();
}
export function letGo() { if (lamp.hold === turn) { lamp.hold = before; before = null; } }
