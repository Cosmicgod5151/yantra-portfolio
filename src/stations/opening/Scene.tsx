"use client";
// The opening: eight buildings that spell his name, the star about to fall on the first, and the great arc.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Ground } from "@/engine/Building";
import { RADIUS } from "@/engine/track";
import { world } from "@/engine/world";
import { greatArc } from "./arc";
import { BUILD } from "./letters";
import { WIDE } from "./plan";

const PAINT = ["cobalt", "bone", "plum", "mint", "brick", "bone", "cobalt", "mint"] as const;

export default function Scene({ station }: StationProps) {
  return (
    <>
      <Ground />
      {WIDE.map((p, i) => <Building key={i} make={(m) => BUILD[p.letter](m, p, PAINT[i])} />)}
      <Building make={(m) => greatArc(m)} />
      <Tail landed={station.notes[0].at} />
    </>
  );
}

/** The falling star's tail: one flat sliver along the way it came. It is gone when the marble lands. */
function Tail({ landed, length = 9 }: { landed: number; length?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const [geometry, material] = useMemo(() => {
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    return [g, new THREE.MeshBasicMaterial({ color: "#FFD9CF", side: THREE.DoubleSide })] as const;
  }, []);
  useFrame(({ camera }) => {
    const place = world.place, mesh = ref.current;
    if (!mesh || !place) return;
    mesh.visible = place.u < landed && place.segment.station.notes[0]?.at === landed;
    if (!mesh.visible) return;
    const { path } = place.segment, last = path[place.segment.pace.findIndex((t) => t >= landed)], from = path[0];
    const back = new THREE.Vector3(from[0] - last[0], from[1] - last[1], from[2] - last[2]).normalize();
    const here = new THREE.Vector3(...world.night!.marble(place.segment, place.u)).sub(new THREE.Vector3(...place.segment.at));
    const left = 1 - (place.u / landed) ** 6, side = new THREE.Vector3().crossVectors(back, camera.getWorldDirection(new THREE.Vector3())).normalize().multiplyScalar(RADIUS * 0.3);
    const p = geometry.attributes.position as THREE.BufferAttribute, tip = here.clone().addScaledVector(back, length * left);
    [here.clone().add(side), here.clone().sub(side), tip].forEach((v, i) => p.setXYZ(i, v.x, v.y, v.z));
    p.needsUpdate = true;
    geometry.computeBoundingSphere();
  }, 5);
  return <mesh ref={ref} geometry={geometry} material={material} />;
}
