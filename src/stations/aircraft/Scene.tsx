"use client";
// The great arc: a measuring arc that climbs to the right, the aircraft of grains above it, and the blade of
// light that the marble carries through it.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { CASTS } from "@/engine/toon";
import { RADIUS, sink } from "@/engine/track";
import { world } from "@/engine/world";
import data from "../../../public/data/aircraft.json";
import { Blade } from "./Blade";
import { Boxes } from "./Boxes";
import { Damage } from "./Damage";
import { ARC, FLOOR, HEAPS, OUT, STEEP, WAY_IN, angle, onArc } from "./plan.mjs";
import { gate, heap, house, peg, ring, stone, under_, wayOut } from "./stone";
import { GIVE_WAY, JOURNEY, bestAt } from "./track";
import { smooth } from "@/engine/math";

/** The shadow is drawn cleaner than life: the arc and its arcade throw the shadow of their front alone. */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);
const { marks, seconds } = JOURNEY;

export default function Scene({ layout }: StationProps) {
  const home = useRef<THREE.Group>(null), way = useRef<THREE.Group>(null), best = useRef<THREE.Group>(null), heaps = useRef<THREE.Group>(null);
  useFrame(() => {
    const place = world.place;
    if (place?.segment.station.slug !== "aircraft") return;
    if (home.current) home.current.position.y = sink((place.u - marks.landed) * seconds, GIVE_WAY);
    if (way.current) way.current.position.y = sink((place.u - marks.caught) * seconds, 0.25);
    if (best.current) {
      best.current.visible = place.u > marks.lip;
      const a = angle(bestAt(place.u)) + ((RADIUS + 0.3) / (ARC.inner - RADIUS)) * (180 / Math.PI);
      best.current.position.set(...onArc(a));
      best.current.rotation.z = (a * Math.PI) / 180;
    }
    // The heaps grow under the grains that fall on them.
    const full = Math.cbrt(smooth(marks.free + (marks.caught - marks.free) * 0.45, marks.caught + 0.02, place.u));
    if (heaps.current) { heaps.current.visible = full > 0; for (const h of heaps.current.children) h.scale.setScalar(Math.max(0.001, full)); }
  }, 5);
  return (
    <>
      <Terrace from={36} to={OUT.to + 2.5} y={FLOOR} front={layout === "tall" ? 130 : 60} />
      <Building make={(m) => m.aqueduct({ points: WAY_IN, radius: RADIUS, ground: FLOOR, paint: "sandstone", span: 8, thick: 2.4 })} />
      <group ref={home}><Building make={(m) => house(m)} layers={SEEN} /><Building make={(m) => house(m, true)} layers={THROWS} /></group>
      <Building make={(m) => { ring(m); gate(m, data.targets.map50); stone(m, data.biggerModel.best.map50); under_(m); }} layers={SEEN} />
      <Building make={(m) => { ring(m, true); under_(m, true); }} layers={THROWS} />
      <group ref={way}><Building make={wayOut} /></group>
      <group ref={best}><Building make={peg} /></group>
      <group ref={heaps}>{Object.values(HEAPS).map((h) => <group key={h.count} position={[h.x, FLOOR, h.z]}><Building make={(m) => heap(m, h.r * 0.985, STEEP)} /></group>)}</group>
      <Blade layout={layout} />
      <Damage />
      <Boxes />
    </>
  );
}
