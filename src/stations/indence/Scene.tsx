"use client";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { CASTS } from "@/engine/toon";
import { RADIUS } from "@/engine/track";
import { PLAN } from "./plan.mjs";
import { well } from "./masonry";

const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);

export default function Scene({ layout }: StationProps) {
  const p = PLAN[layout];
  return (
    <>
      <Building layers={SEEN} userData={{ floor: true }} deps={[p]} make={(m) => {
        m.box({ at: [56, p.floor(8) - 30, -63], size: [107, p.rim - p.floor(8) + 30, 118], paint: "floor" });
      }} />
      <Building layers={SEEN} deps={[p]} make={(m) => well(m, p)} />
      <Building deps={[p]} make={(m) => {
        m.channel({ points: [[0, 0, 0], [p.left[1] - 6, -0.6, 0]], radius: RADIUS, paint: "sandstone" });
        m.box({ at: [11, p.rim, 0], size: [22, 1.2, 2.4], paint: "sandstone" });
        for (let k = 1; k <= 7; k++) {
          const dir = p.isRight(k) ? 1 : -1, x = p.tip(k) + dir * 12, y = p.floor(k), z = p.lane(k - 1) - 1.5, paint = (["sandstone", "mint", "mint", "sandstone", "brick", "bone", "sandstone"] as const)[k - 1];
          m.box({ at: [x, y, z], size: [16, 13, 2.5], paint });
          m.door({ at: [x, y, z + 1.25], size: [1, 2] });
        }
      }} />
      <Terrace from={2.5} to={152} y={p.floor(8) - 2} front={130} back={-60} drop={60} />
    </>
  );
}
