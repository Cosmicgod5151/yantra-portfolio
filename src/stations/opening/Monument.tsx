"use client";
// The great staircase: a wall with eight letters cut right through it, giant steps along its top,
// small flights for people, doors at its foot and a domed pavilion on the highest step.
import * as THREE from "three";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { gate } from "./gates";
import type { Plan, Tier } from "./plan";

/** On SEEN a shape is drawn but throws no shadow. On CASTS it throws a shadow but isn't drawn. */
export const SEEN = new THREE.Layers(), CASTS = new THREE.Layers();
CASTS.set(1);

export const openings = ({ steps }: Tier, { s, b, g }: Plan) => steps.map((t) => gate(t.letter, { w: t.w, h: t.h, s, b, g }, t.at, t.sill));

/** The wall as a flat outline, with the letters as holes. A wall that stands on a terrace starts at the terrace's landings. */
function outline(tier: Tier, plan: Plan, cut = true) {
  const { steps } = tier, below = plan.tiers[plan.tiers.indexOf(tier) + 1], shape = new THREE.Shape();
  const foot = below ? below.steps.flatMap((t): [number, number][] => [[t.x0, t.top - 1.2], [t.x1, t.top - 1.2]]) : ([[0, 0], [steps[steps.length - 1].x1, 0]] as [number, number][]);
  foot.reverse().forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  for (const t of steps) shape.lineTo(t.x0, t.top).lineTo(t.x1, t.top);
  if (cut) shape.holes.push(...openings(tier, plan).flat());
  return shape;
}

/** The inner faces of an opening, from the front of the wall to its back. */
function reveal(path: THREE.Path, depth: number) {
  let p = path.getPoints(1);
  if (p[0].distanceTo(p[p.length - 1]) < 1e-6) p = p.slice(0, -1);
  if (THREE.ShapeUtils.isClockWise(p)) p.reverse();
  const at: number[] = [], normal: number[] = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], l = a.distanceTo(b);
    if (l < 1e-6) return;
    const n = [-(b.y - a.y) / l, (b.x - a.x) / l, 0];
    for (const [q, z] of [[a, 0], [b, 0], [b, -depth], [a, 0], [b, -depth], [a, -depth]] as [THREE.Vector2, number][]) { at.push(q.x, q.y, z); normal.push(...n); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  return g;
}

/** Small flights that climb each giant step. They stand at the back, so the marble has the front to itself. */
function flights(m: Mason, { steps, deep, z }: Tier, flat = false) {
  steps.forEach((t, i) => {
    if (!i) return;
    const rise = steps[i - 1].top - t.top, run = rise * 1.12;
    m.stairs({ at: [t.x0 + run / 2, t.top, flat ? z - 0.03 : z - deep + 0.9], size: [run, rise, flat ? 0.05 : 1.2], steps: Math.round(rise / 0.42), turn: 180, paint: "cobalt" });
  });
}

function pavilion(m: Mason, x: number, y: number, z: number) {
  for (const [a, c] of [[-1.1, 1.1], [1.1, 1.1], [-1.1, -1.1], [1.1, -1.1]]) m.box({ at: [x + a, y, z + c], size: [0.32, 1.9, 0.32], paint: "bone" });
  m.box({ at: [x, y + 1.9, z], size: [3, 0.34, 3], paint: "bone" });
  m.dome({ at: [x, y + 2.24, z], radius: 1.18, paint: "bone" });
  // Whoever keeps watch up there. At night, their lamp.
  m.door({ at: [x + 0.1, y, z + 0.4], size: [0.62, 1.25] });
}

export function Monument({ plan }: { plan: Plan }) {
  return (
    <>
      <Building layers={SEEN} deps={[plan]} make={(m) => {
        const move = new THREE.Matrix4();
        plan.tiers.forEach((tier, k) => {
          const { steps, z, deep } = tier, below = plan.tiers[k + 1];
          move.makeTranslation(0, 0, z);
          m.add(new THREE.ShapeGeometry(outline(tier, plan)), "cobalt", move);
          for (const path of openings(tier, plan).flat()) m.add(reveal(path, plan.wall), "gate", move);
          steps.forEach((t, i) => {
            const next = steps[i + 1]?.top ?? 0, mid = (t.x0 + t.x1) / 2;
            m.box({ at: [mid, t.top - 1.4, z - deep / 2], size: [t.x1 - t.x0, 1.4, deep], paint: "cobalt" });
            m.box({ at: [t.x1 - 0.4, next, z - deep / 2], size: [0.8, t.top - next, deep], paint: "cobalt" });
          });
          flights(m, tier);
          // Doors stand on whatever is underfoot: the ground, or the landings of the terrace in front.
          for (const t of below?.steps ?? steps) m.door({ at: [(t.x0 + t.x1) / 2, below ? t.top : 0, z], size: [1, 2] });
        });
        pavilion(m, 2.1, plan.tiers[0].steps[0].top, plan.tiers[0].z - 2.3);
      }} />
      {/* Only the front of each wall throws the shadow, uncut, and everything on top of it from the same plane: one clean
          outline on the ground. The light that comes through the letters is drawn on it afterwards, in Light.tsx. */}
      <Building layers={CASTS} deps={[plan]} make={(m) => {
        for (const tier of plan.tiers) { m.slab({ at: [0, 0, tier.z + 0.12], shape: outline(tier, plan, false), depth: 0.15, paint: "cobalt" }); flights(m, tier, true); }
        pavilion(m, 2.1, plan.tiers[0].steps[0].top, plan.tiers[0].z - 0.6);
      }} />
    </>
  );
}
