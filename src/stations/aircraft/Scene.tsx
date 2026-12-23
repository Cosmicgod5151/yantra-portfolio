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
import { FLOOR, OUT, WAY_IN } from "./plan.mjs";
import { gate, house, ring, under_, wayOut } from "./stone";
import { GIVE_WAY, JOURNEY } from "./track";

/** The shadow is drawn cleaner than life: the arc and its arcade throw the shadow of their front alone. */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);
const { marks, seconds } = JOURNEY;

export default function Scene({ layout }: StationProps) {
  const home = useRef<THREE.Group>(null), way = useRef<THREE.Group>(null);
  useFrame(() => {
    const place = world.place;
    if (place?.segment.station.slug !== "aircraft") return;
    if (home.current) home.current.position.y = sink((place.u - marks.landed) * seconds, GIVE_WAY);
    if (way.current) way.current.position.y = sink((place.u - marks.caught) * seconds, 0.25);
  }, 5);
  return (
    <>
      <Terrace from={36} to={OUT.to + 2.5} y={FLOOR} front={60} />
      <Building make={(m) => m.aqueduct({ points: WAY_IN, radius: RADIUS, ground: FLOOR, paint: "sandstone", span: 8, thick: 2.4 })} />
      <group ref={home}><Building make={(m) => house(m)} layers={SEEN} /><Building make={(m) => house(m, true)} layers={THROWS} /></group>
      <Building make={(m) => { ring(m); gate(m, data.targets.map50); under_(m); }} layers={SEEN} />
      <Building make={(m) => { ring(m, true); under_(m, true); }} layers={THROWS} />
      <group ref={way}><Building make={wayOut} /></group>
      <Blade layout={layout} />
      <Damage />
      <Boxes />
    </>
  );
}
