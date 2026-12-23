"use client";
// The question itself: a small golden tablet. Four of them wait in an arcade on the rim. The one that is
// picked hops into the channel behind the marble and follows it down, until it is stopped.
import type { Layout, V3 } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { lerp, lerp3, smooth } from "@/engine/math";
import { along as onPath } from "@/engine/night";
import { Pieces } from "@/engine/Pieces";
import { RADIUS } from "@/engine/track";
import { PLAN } from "./plan.mjs";
import { QUESTIONS, STOP, picked, question } from "./state";
import { MARKS, WAY } from "./track";
import { along, second } from "./use";

/** The arches stand on a podium, high enough to look over the channel. */
const ARCH = { x: (i: number) => 5.6 + i * 4.1, z: -4.5, up: 2.5 };
function arcade(m: Mason) {
  const y = PLAN.wide.rim + ARCH.up, x0 = 3.4, x1 = 20.1, high = 5.3, z = -3.6;
  const s: [number, number][] = [[x0, 0]];
  for (let i = 0; i < 4; i++) { const c = ARCH.x(i), r = 1.25; s.push([c - r, 0], [c - r, 2.4]); for (let k = 0; k <= 14; k++) { const a = Math.PI - (Math.PI * k) / 14; s.push([c + Math.cos(a) * r, 2.4 + Math.sin(a) * r]); } s.push([c + r, 0]); }
  s.push([x1, 0], [x1, high], [x0, high]);
  m.slab({ at: [0, y, z], shape: s, depth: 1.1, paint: "brick" });
  m.box({ at: [(x0 + x1) / 2, y - ARCH.up, z - 1.2], size: [x1 - x0 + 1.2, ARCH.up, 4], paint: "brick" });
  m.box({ at: [(x0 + x1) / 2, y, z - 2], size: [x1 - x0, high, 1.8], paint: "brickDeep" }).box({ at: [(x0 + x1) / 2, y + high, z - 1.3], size: [x1 - x0 + 0.9, 0.6, 3.6], paint: "brick" });
}

export function Arcade() {
  return (
    <>
      <Building make={arcade} />
      {/* The arch of the chosen question is lit. */}
      <Pieces count={4} place={(i, b) => { b.position.set(ARCH.x(i), PLAN.wide.rim + ARCH.up + 1.85, -4.68); b.scale.set(2.5, 3.7, 0.04); b.paint = QUESTIONS[i] === question.value ? "door" : "brickDeep"; }} />
    </>
  );
}

/** How far the question may go. Its tablet waits right in front of whatever stopped it. */
const limit = (layout: Layout) => { const m = MARKS[layout], s = STOP[question.value]; return s === 1 ? m.wait1 : s === 2 ? m.wait2 : s === 3 ? m.wait3 : m.quay; };

export function Carried({ layout }: { layout: Layout }) {
  const rim = PLAN[layout].rim, way = WAY[layout];
  return (
    <Pieces count={8} place={(i, b) => {
      const u = along(), m = MARKS[layout], s = second(layout), q = i >> 1, mine = QUESTIONS[q] === question.value;
      const home: V3 = [ARCH.x(q), rim + ARCH.up + 0.72, ARCH.z + 0.45];
      let at = home, k = 0;
      if (mine) {
        const v = Math.min(u - 0.42 * s, limit(layout)), [x, y, z] = onPath(way.path, way.pace, Math.max(0, v)), hop = smooth(m.pick, m.pick + 0.6 * s, u);
        at = lerp3(home, [x, y - RADIUS + 0.75, z], hop);
        at[1] += Math.sin(hop * Math.PI) * 1.8;
        k = smooth(0, 0.3, picked.since) * (1 - smooth(0.3, 0.7, picked.since));
      }
      at = [at[0], at[1] + k * 0.7, at[2]];
      // The tablet, and three lines of writing on it.
      if (i % 2 === 0) { b.position.set(...at); b.scale.set(1.75, 1.35, 0.42); b.paint = "marigold"; return; }
      b.position.set(at[0] - 0.1, at[1] + 0.12, at[2] + 0.23);
      b.scale.set(1.1, 0.16, 0.03);
      b.paint = "brickDeep";
      void lerp;
    }} />
  );
}
