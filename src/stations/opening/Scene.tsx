"use client";
// The opening: eight buildings that spell his name, the star about to fall on the first, and the great arc.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Ground } from "@/engine/Building";
import { CASTS } from "@/engine/toon";
import { RADIUS } from "@/engine/track";
import { world } from "@/engine/world";
import { greatArc } from "./arc";
import { BUILD } from "./letters";
import { ARC, PLAZA, PLOTS } from "./plan";

/**
 * The shadow is drawn like the rest of the poster: each letter throws the shadow of its front wall alone, so
 * light still comes through every opening and the ground spells the name again.
 */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);

const PAINT = ["cobalt", "bone", "plum", "mint", "brick", "bone", "cobalt", "mint"] as const;

export default function Scene({ station, layout }: StationProps) {
  const notes = (layout === "tall" && station.tall?.notes) || station.notes;
  return (
    <>
      {layout === "tall" ? <Plazas /> : <Ground />}
      {PLOTS[layout].map((p, i) => (
        <group key={layout + i} name={`letter-${i}`}>
          <Building make={(m) => BUILD[p.letter](m, p, PAINT[i])} layers={SEEN} />
          <Building make={(m) => BUILD[p.letter](m, { ...p, d: 0.04 }, PAINT[i], true)} layers={THROWS} />
        </group>
      ))}
      <Building make={(m) => greatArc(m, ARC[layout], layout === "tall" ? PLAZA.high : 0)} deps={[layout]} layers={SEEN} />
      <Building make={(m) => greatArc(m, ARC[layout], layout === "tall" ? PLAZA.high : 0, true)} deps={[layout]} layers={THROWS} />
      <Tail landed={notes[0].at} length={layout === "tall" ? 6 : 9} />
    </>
  );
}

/** Two flat grounds and the giant steps between them. */
function Plazas() {
  return (
    <Building make={(m) => {
      const { high, edge, steps, tread } = PLAZA, wide = 300, far = 200;
      m.box({ at: [0, -0.5, 0], size: [wide, 0.5, far], paint: "floor" });
      for (let i = 0; i < steps; i++) m.box({ at: [0, 0, edge - tread * (i + 0.5)], size: [wide, (high * (i + 1)) / steps, tread], paint: "floor" });
      m.box({ at: [0, 0, edge - tread * steps - far / 2], size: [wide, high, far], paint: "floor" });
    }} />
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
    world.star = mesh.visible = place.u < landed && place.segment.notes[0]?.at === landed;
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
  useEffect(() => () => { world.star = false; }, []);
  return <mesh ref={ref} geometry={geometry} material={material} />;
}
