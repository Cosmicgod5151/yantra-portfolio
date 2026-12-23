"use client";
// The twin towers: what is open in one is solid in the other. A dish between them hears both and sorts the marble.
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { guide } from "@/engine/Marble";
import { sink } from "@/engine/track";
import { world } from "@/engine/world";
import { CUPS, DISH, JOURNEY, OUT, VERDICTS, restIn } from "./plan";
import { SLUG, along, cupAt, dishAt, guideMarble, litAt, live, pointerAt } from "./sort";
import { BAYS, base, bay, cup, dish, pointer, posts, tower, wayIn, wayOut } from "./stones";
import { PIVOTS } from "./view.mjs";

const { marks, seconds } = JOURNEY, TWO = [0, 1] as const, LEAN = 0.42, FOUR = Array.from({ length: BAYS }, (_, k) => k);

/** The rooms lie inside the walls: they throw no shadow of their own. */
const SEEN = new THREE.Layers();

export default function Scene({ layout }: StationProps) {
  const towers = useRef<(THREE.Group | null)[]>([]), hands = useRef<(THREE.Group | null)[]>([]), cups = useRef<(THREE.Group | null)[]>([]), rooms = useRef<(THREE.Group | null)[]>([]), plate = useRef<THREE.Group>(null);
  useEffect(() => {
    guide[SLUG] = guideMarble(() => world.night?.segments.find((s) => s.station.slug === SLUG)?.at);
    return () => { delete guide[SLUG]; };
  }, []);
  useFrame(live, 2);
  useFrame(() => {
    const u = along(), now = u * seconds;
    for (const i of TWO) {
      const t = towers.current[i], h = hands.current[i];
      if (t) t.position.y = sink(now - marks[i ? "two" : "one"] * seconds);
      if (h) h.rotation.z = pointerAt(i, u);
    }
    rooms.current.forEach((g, i) => { if (!g) return; const on = litAt(i % BAYS, u); g.children[0].visible = on; g.children[1].visible = !on; });
    if (plate.current) {
      const { to, lean, sunk } = dishAt(u), [x, , z] = restIn(to), dx = x - DISH.at[0], dz = z - DISH.at[2], far = Math.hypot(dx, dz);
      plate.current.position.y = DISH.at[1] + sunk;
      plate.current.quaternion.setFromAxisAngle(axis.set(dz / far, 0, -dx / far), LEAN * lean);
    }
    VERDICTS.forEach((v, i) => {
      const g = cups.current[i], { sunk, turn } = cupAt(v, u);
      if (g) { g.position.y = CUPS[v][1] + sunk; g.rotation.x = turn; }
    });
  }, 5);
  return (
    <>
      <Terrace from={-42} to={OUT.to} y={0} front={layout === "tall" ? 130 : 80} />
      <Building make={(m) => { wayIn(m); wayOut(m); base(m, "plum", "plum"); posts(m); }} />
      {TWO.map((i) => (
        <group key={i} ref={(g) => { towers.current[i] = g; }}>
          <Building make={(m) => tower(m, i)} />
          {FOUR.map((k) => <group key={k} ref={(g) => { rooms.current[i * BAYS + k] = g; }}>{[true, false].map((on) => <Building key={`${on}`} layers={SEEN} make={(m) => bay(m, i, k, on)} />)}</group>)}
          <group ref={(g) => { hands.current[i] = g; }} position={PIVOTS[i]}><Building make={pointer} /></group>
        </group>
      ))}
      <group ref={plate} position={DISH.at}><Building make={dish} /></group>
      {VERDICTS.map((v, i) => <group key={v} ref={(g) => { cups.current[i] = g; }} position={CUPS[v]}><Building make={(m) => cup(m, "bone")} /></group>)}
    </>
  );
}
const axis = new THREE.Vector3();
