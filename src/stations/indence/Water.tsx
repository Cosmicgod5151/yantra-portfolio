"use client";
// The bottom of the well: a white quay, and the water the answer appears in. The seven brightest stars in it
// are the papers behind the answer. After a refusal it stays dark.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Layout } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { smooth } from "@/engine/math";
import { Pieces } from "@/engine/Pieces";
import { flat } from "./flat";
import { doorway, wall } from "./masonry";
import { PLAN, POOL, RIGHT, UP, type Plan } from "./plan.mjs";
import { sevenAt } from "./seven";
import { passes } from "./state";
import { MARKS } from "./track";
import { along, second, useWell } from "./use";

export function quay(m: Mason, p: Plan) {
  const x0 = p.left[0], x1 = p.right[1] + 8, y = p.floor(8), z0 = p.face(7), z1 = p.face(8), mid = (x0 + x1) / 2;
  m.box({ at: [mid, p.plain - 2, (z0 + z1) / 2], size: [x1 - x0, y - 1.1 - p.plain + 2, z1 - z0], paint: wall(1) });
  m.box({ at: [mid, y - 1.1, (z0 + z1) / 2 + 0.2], size: [x1 - x0, 1.1, z1 - z0 + 0.4], paint: "bone" });
  // Low steps into the water, and a few doors in the wall behind.
  for (let i = 0; i < 3; i++) m.box({ at: [mid, p.plain - 1, z1 + 0.6 + i * 0.9], size: [x1 - x0, y - p.plain + 1 - 0.8 * (i + 1), 1], paint: "bone" });
  for (let i = 0; i < 4; i++) doorway(m, p.right[0] + 3 + i * 5.4, y, z0, "bone");
  // The rim of the basin.
  const a = z1 + POOL.back, b = z1 + POOL.front, h = p.pool + 0.75 - p.plain;
  m.box({ at: [(POOL.left + POOL.right) / 2, p.plain, b + 0.6], size: [POOL.right - POOL.left + 2.4, h, 1.2], paint: "bone" });
  m.box({ at: [POOL.right + 0.6, p.plain, (a + b) / 2 + 2], size: [1.2, h, b - a - 3], paint: "bone" });
}

/** A star with eight points that lies flat on the water, drawn so that it looks upright from where we stand. */
const STAR = (() => {
  const a = RIGHT[0], b = RIGHT[2], c = UP[0], d = UP[2], det = a * d - b * c, at = (x: number, y: number) => [(x * d - b * y) / det, 0, (a * y - x * c) / det], v: number[] = [];
  const point = (i: number) => { const t = (i * Math.PI) / 8, r = i % 2 ? 0.3 : i % 4 ? 0.58 : 1.02; return at(Math.sin(t) * r, Math.cos(t) * r); };
  for (let i = 0; i < 16; i++) v.push(0, 0, 0, ...point(i + 1), ...point(i));
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  return g.setAttribute("normal", new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
})();

export function Water({ layout }: { layout: Layout }) {
  const p = PLAN[layout];
  const line = useMemo(() => {
    const g = new THREE.BufferGeometry(), v: number[] = [], at = sevenAt(layout), t = 0.07;
    for (let i = 0; i < at.length - 1; i++) {
      const [ax, y, az] = at[i], [bx, , bz] = at[i + 1], l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * t * 1.4, nz = ((bx - ax) / l) * t * 2.4, gap = 1.1 / l;
      const px = ax + (bx - ax) * gap, pz = az + (bz - az) * gap, qx = bx - (bx - ax) * gap, qz = bz - (bz - az) * gap;
      v.push(px - nx, y, pz - nz, px + nx, y, pz + nz, qx - nx, y, qz - nz, px + nx, y, pz + nz, qx + nx, y, qz + nz, qx - nx, y, qz - nz);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.Mesh(g, flat("#C4D2FF", 0.55));
    m.renderOrder = 4;
    return m;
  }, [layout]);
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose(); }, [line]);
  useWell(layout, (u, m) => { line.visible = passes(7) && u > m.in8 + 0.5 * second(layout); });
  return (
    <>
      <Building make={(m) => m.box({ at: [(POOL.left + POOL.right) / 2, p.pool - 0.3, p.face(8) + (POOL.front + POOL.back) / 2], size: [POOL.right - POOL.left, 0.3, POOL.front - POOL.back], paint: "water" })} deps={[p]} />
      <primitive object={line} />
      <Pieces count={7} shape={STAR} place={(i, b) => {
        const u = along(), m = MARKS[layout], s = second(layout), k = passes(7) ? smooth(m.in8 - 0.2 * s + i * 0.12 * s, m.in8 + 0.5 * s + i * 0.12 * s, u) : 0;
        if (k <= 0) return false;
        b.position.set(...sevenAt(layout)[i]);
        b.scale.setScalar(k);
        b.paint = "door";
      }} />
    </>
  );
}
