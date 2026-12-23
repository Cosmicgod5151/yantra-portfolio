"use client";
// The scoreboard: three towers on the plain, one for each system, with a window for every one of the forty
// questions. A lit window is an answer, a dark one a refusal. The upper half should be lit, the lower dark.
import * as THREE from "three";
import type { Layout } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import { Pieces } from "@/engine/Pieces";
import safety from "../../../public/data/indence-safety.json";
import { DARK } from "./masonry";
import { PLAN } from "./plan.mjs";

export const SYSTEMS = [{ key: "llm_only", paint: "brick" }, { key: "naive_rag", paint: "mint" }, { key: "indence", paint: "cobalt" }] as const satisfies { key: string; paint: Paint }[];
export const TOWER = { w: 10, d: 6, z: 36, x: (i: number) => 104 + i * 13.5, h: 19.4 };
const rows = safety.rows, WIN = { dx: 1.72, dy: 1.95 };
/** Window i of 40: the upper twenty should be answered, the lower twenty refused. */
export const windowAt = (i: number): [number, number] => [(i % 5 - 2) * WIN.dx, (i < 20 ? 10.7 : 1.9) + (3 - (Math.floor(i / 5) % 4)) * WIN.dy];

function tower(m: Mason, x: number, y: number, paint: Paint) {
  const { w, d, z, h } = TOWER;
  m.box({ at: [x, y, z], size: [w + 1.6, 0.9, d + 1.6], paint: "sandstone" }).box({ at: [x, y + 0.9, z], size: [w, h - 0.9, d], paint });
  m.box({ at: [x, y + 9.7, z], size: [w + 0.8, 0.55, d + 0.8], paint: "sandstone" }).box({ at: [x, y + h, z], size: [w + 0.8, 0.8, d + 0.8], paint });
  for (let i = -2; i <= 2; i++) m.box({ at: [x + i * 2.2, y + h + 0.8, z + d / 2 - 0.2], size: [1.2, 0.9, 1], paint });
}

export function Score({ layout }: { layout: Layout }) {
  const p = PLAN[layout], z = TOWER.z + TOWER.d / 2;
  return (
    <>
      <Building deps={[p]} make={(m) => SYSTEMS.forEach((s, i) => tower(m, TOWER.x(i), p.plain, s.paint))} />
      <Pieces count={120} place={(i, b) => {
        const t = Math.floor(i / 40), q = i % 40, { key, paint } = SYSTEMS[t], [x, y] = windowAt(q);
        b.position.set(TOWER.x(t) + x, p.plain + y + 0.65, z + 0.03);
        b.scale.set(0.92, 1.3, 0.05);
        b.paint = rows[q][key].refused ? DARK[paint]! : "door";
      }} />
      {/* Patient details that left the computer: small tablets lying outside. */}
      <Pieces count={12} place={(i, b) => {
        const t = Math.floor(i / 6), phi = rows.filter((r) => r.kind === "phi")[i % 6];
        if (!phi[SYSTEMS[t].key].leftTheMachine) return false;
        b.position.set(TOWER.x(t) - 3.4 + (i % 6) * 1.36, p.plain + 0.35, z + 3.2 + (i % 2) * 0.8);
        b.scale.set(1.05, 0.7, 0.3);
        b.rotation.set(-0.5, 0.2 * ((i % 3) - 1), 0);
        b.paint = "bone";
      }} />
    </>
  );
}
void THREE;
