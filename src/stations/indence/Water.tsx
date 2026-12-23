"use client";
// The bottom of the well: a white quay, and the water the answer appears in. The seven brightest stars in it
// are the papers behind the answer. After a refusal it stays dark.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Layout, V3 } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { smooth } from "@/engine/math";
import { Pieces } from "@/engine/Pieces";
import { flat } from "./flat";
import { doorway, wall } from "./masonry";
import { PLAN, POOL, SEVEN, type Plan } from "./plan.mjs";
import { passes } from "./state";
import { MARKS } from "./track";
import { along, second, useWell } from "./use";

/** The seven stars, in the well's own units. */
export const sevenAt = (p: Plan): V3[] => {
  const w = (POOL.right - POOL.left) / 2, d = (POOL.front - POOL.back) / 2;
  return SEVEN.map(([x, z]): V3 => [POOL.left + w + x * w, p.pool + 0.1, p.face(8) + POOL.back + d + z * d]);
};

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

export function Water({ layout }: { layout: Layout }) {
  const p = PLAN[layout];
  const line = useMemo(() => {
    const g = new THREE.BufferGeometry(), v: number[] = [], at = sevenAt(p), t = 0.07;
    for (let i = 0; i < at.length - 1; i++) {
      const [ax, y, az] = at[i], [bx, , bz] = at[i + 1], l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * t * 1.4, nz = ((bx - ax) / l) * t * 2.4, gap = 1.1 / l;
      const px = ax + (bx - ax) * gap, pz = az + (bz - az) * gap, qx = bx - (bx - ax) * gap, qz = bz - (bz - az) * gap;
      v.push(px - nx, y, pz - nz, px + nx, y, pz + nz, qx - nx, y, qz - nz, px + nx, y, pz + nz, qx + nx, y, qz + nz, qx - nx, y, qz - nz);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.Mesh(g, flat("#C4D2FF", 0.55));
    m.renderOrder = 4;
    return m;
  }, [p]);
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose(); }, [line]);
  useWell(layout, (u, m) => { line.visible = passes(7) && u > m.in8 + 0.5 * second(layout); });
  return (
    <>
      <Building make={(m) => m.box({ at: [(POOL.left + POOL.right) / 2, p.pool - 0.3, p.face(8) + (POOL.front + POOL.back) / 2], size: [POOL.right - POOL.left, 0.3, POOL.front - POOL.back], paint: "water" })} deps={[p]} />
      <primitive object={line} />
      <Pieces count={7} shape="ball" place={(i, b) => {
        const u = along(), m = MARKS[layout], s = second(layout), k = passes(7) ? smooth(m.in8 - 0.2 * s + i * 0.12 * s, m.in8 + 0.5 * s + i * 0.12 * s, u) : 0;
        if (k <= 0) return false;
        b.position.set(...sevenAt(p)[i]);
        b.scale.set(1.15 * k, 0.2, 1.15 * k * 2.2);
        b.paint = "door";
      }} />
    </>
  );
}
