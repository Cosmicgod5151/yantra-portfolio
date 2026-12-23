// What the visitor has chosen, shared by the page and the 3D, and how heavy stone answers it.
import * as THREE from "three";
import type { Layout } from "@/engine/contract";
import { clip, touch } from "@/audio";
import { clamp, lerp, smooth } from "@/engine/math";
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";
import { pause } from "@/ui/run";
import type { Guided } from "@/engine/Marble";
import { FORK, JOURNEY, SWING, TIP, YAW, dip, fly, grown, lean, runUp, seat, settle } from "./plan";
import { RADIUS } from "@/engine/track";

export type Side = "hiring" | "website";
export const side = signal<Side | null>(null);
/** The side somebody is pointing at: the crescent leans a little towards it, to show what a press would do. */
const near = signal<Side | null>(null);
export const hint = (to: Side | null) => { near.set(to); world.stir(0.2); };
/** Tips the crescent. It is the visitor's marble now, so a night that runs by itself stops here. */
export function choose(to: Side) {
  if (side.value === to) return;
  pause();
  side.set(to);
  world.stir(0.2);
  // Stone gives way, then the marble arrives on the other side.
  const pan = to === "hiring" ? -0.6 : 0.6;
  clip("thud", 0.2, 0.8, pan / 2);
  clearTimeout(arriving);
  arriving = setTimeout(() => touch({ voice: "brass", step: to === "hiring" ? 2 : 4, force: 0.5, pan }), 620);
}
let arriving: ReturnType<typeof setTimeout> | undefined;
const way = (s: Side | null) => (s === "hiring" ? -1 : s === "website" ? 1 : 0);
const goal = () => TIP * (way(side.value) + 0.16 * (way(near.value) - way(side.value)) * (near.value ? 1 : 0));

/** How far the crescent is tipped by hand, and where the marble has rolled to because of it. */
export const rock = { tip: 0, tipping: 0, roll: 0, rolling: 0 };
let clock = -1;
/** Once per frame: stone first, then the marble after it, both with weight. */
export function swing() {
  const to = goal(), dt = Math.min(0.1, world.clock - clock);
  clock = world.clock;
  if (world.still || world.reduced) { Object.assign(rock, { tip: to, roll: to, tipping: 0, rolling: 0 }); return; }
  for (let left = dt; left > 0; left -= 1 / 240) {
    const h = Math.min(left, 1 / 240);
    rock.tipping += ((to - rock.tip) * 42 - rock.tipping * 7) * h; rock.tip += rock.tipping * h;
    rock.rolling += ((rock.tip - rock.roll) * 8 - rock.rolling * 1.7) * h; rock.roll += rock.rolling * h;
  }
  if (Math.abs(rock.tip - to) + Math.abs(rock.roll - to) + Math.abs(rock.tipping) + Math.abs(rock.rolling) > 2e-4) world.stir(0.1);
}

/** Everything about the fork at a point of the way: how far it is tipped and where the marble lies on it. */
export function forkAt(layout: Layout, u: number) {
  const { marks, seconds } = JOURNEY[layout], s = (u - marks.landed) * seconds;
  const near = smooth(marks.landed, marks.settled, u), half = FORK[layout].half * (Math.PI / 180), way = rock.tip / TIP;
  const k = clamp((u - marks.leaves) / (marks.free - marks.leaves)), side = Math.sign(way) || 1, much = Math.min(1, Math.abs(way));
  const own = s < 0 ? settle(0) : settle(s), rest = own + rock.roll * near;
  // Off on the chosen side; the less it is tipped, the more it stays in the middle and is thrown straight up.
  const roll = k ? rest + (half * side * runUp((rest * side) / half, k) - rest) * much : rest;
  const tip = (s > 0 && s < SWING ? lean(s) : 0) + rock.tip + 0.16 * (roll - rest) * Math.sin(Math.PI * k);
  // Once the marble has left, the crescent rocks back to level and cradles the sun. A new choice still makes it nod.
  const free = smooth(marks.free, marks.free + 0.075, u), shown = tip * (1 - free) + 0.05 * rock.tipping * free;
  // extra is how much further the hand has sent it than the track alone would.
  return { tip, shown, roll, way, extra: roll - own, sunk: u < marks.free ? dip(k) * (1 - much) : 0 };
}

/** Where the sun shines from in the last picture: degrees round from straight behind, and above the ground. */
const SUNRISE = { around: -32, up: 23 };
/** As the marble turns into the sun it takes over the light, and every shadow turns to follow it. */
export function holdLight(layout: Layout) {
  const { marks } = JOURNEY[layout];
  return (light: THREE.Vector3) => {
    const place = world.place;
    if (place?.segment.station.slug !== "contact" || place.u < marks.free) return;
    const k = smooth(marks.free, marks.up, place.u), around = lerp(Math.atan2(light.x, -light.z), (SUNRISE.around * Math.PI) / 180, k), up = lerp(Math.asin(light.y), (SUNRISE.up * Math.PI) / 180, k);
    light.set(Math.sin(around) * Math.cos(up), Math.sin(up), -Math.cos(around) * Math.cos(up));
  };
}

/** It rolls around the line that points at us. */
const facing = new THREE.Vector3(Math.sin((YAW * Math.PI) / 180), 0, Math.cos((YAW * Math.PI) / 180)), spin = new THREE.Quaternion(), was = new THREE.Quaternion();

/** Takes the marble from the moment it lands: across the crescent, off its end and up as the sun. */
export function guideMarble(layout: Layout, origin: [number, number, number]) {
  return (m: Guided, u: number) => {
    const fork = FORK[layout], { marks, sun } = JOURNEY[layout];
    if (u < marks.landed) return;
    const { tip, roll, way, extra, sunk } = forkAt(layout, u), here = seat(fork, roll, tip);
    here[1] += sunk;
    spin.setFromAxisAngle(facing, (-extra * (fork.inner - RADIUS)) / RADIUS).multiply(was.set(...m.turn));
    m.turn = [spin.x, spin.y, spin.z, spin.w];
    if (u <= marks.free) { m.at = [origin[0] + here[0], origin[1] + here[1], origin[2] + here[2]]; return; }
    const k = clamp((u - marks.free) / (marks.up - marks.free)), p = fly(fork, here, way, sun, k);
    m.at = [origin[0] + p[0], origin[1] + p[1], origin[2] + p[2]];
    m.radius = grown(sun, k);
    m.flat = smooth(RADIUS * 1.6, RADIUS * 5, m.radius);
    m.casts = false;
  };
}
