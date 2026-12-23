"use client";
// The broken dial: a house with a window for every test, inside a great measuring arch. The marble is its heart.
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Layout, StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { grainUniforms } from "@/engine/Grains";
import { guide } from "@/engine/Marble";
import { clamp, lerp, smooth } from "@/engine/math";
import { Pieces } from "@/engine/Pieces";
import { CASTS } from "@/engine/toon";
import { sink } from "@/engine/track";
import { world } from "@/engine/world";
import { heart, live, risen } from "./heart";
import { DIAL, DRUM, JOURNEY, NEEDLE, OUT, PANES, PILLOW } from "./plan";
import { LINE, RIGHT } from "./pulse.mjs";
import { base, bell, dial, drum, needle, pillow, stair, wayIn, wayOut } from "./stones";
import station from "./station";

const { marks, seconds, beats } = JOURNEY, EDGE = OUT[OUT.length - 1][0];
/** The dial throws the shadow of its arch alone, as the letters do, so the ground shows the dial once more. */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);

/** How far along this station the marble is: 0 before it, 1 after it. */
function along() {
  const place = world.place;
  if (!place) return 0;
  return place.segment.station.slug === station.slug ? place.u : place.segment.station.order < station.order ? 0 : 1;
}
/** Seconds since the drum was last struck, by the marble's own way or by the visitor. */
function struck(u: number) {
  const now = u * seconds;
  let last = 99;
  for (const b of beats) if (now >= b) last = now - b;
  return Math.min(last, heart.since);
}

export default function Scene({ layout }: StationProps) {
  const apron = useRef<THREE.Group>(null), hand = useRef<THREE.Group>(null), skin = useRef<THREE.Group>(null), soft = useRef<THREE.Group>(null);
  useEffect(() => {
    // While the visitor plays, the marble beats on its drum.
    guide[station.slug] = (m, u) => { if (u > marks.lands && u < marks.counted) m.at[1] += heart.up; };
    return () => { delete guide[station.slug]; };
  }, []);
  useFrame(live, 2);
  useFrame(() => draw(layout), 4);
  useFrame(() => {
    const u = along(), now = u * seconds;
    // On a phone the last words stand where the terrace would end. It ends a little later there, until they are gone.
    if (apron.current) apron.current.scale.x = Math.max(1e-3, 1 - smooth(0.93, 1, u));
    if (hand.current) hand.current.rotation.z = NEEDLE.sag + risen(u);
    if (skin.current) skin.current.position.y = DRUM.at[1] + beats.reduce((y, b) => y + sink(now - b, 0.42), 0) + sink(heart.since, 0.16);
    if (soft.current) { const k = 1 + sink(now - marks.lies * seconds, 0.5) * 0.5; soft.current.scale.y = k; soft.current.position.y = PILLOW.at[1] * (1 - k); }
  }, 5);
  return (
    <>
      <Terrace from={-42} to={EDGE} y={0} front={layout === "tall" ? 130 : 80} />
      {layout === "tall" && <group ref={apron} position-x={EDGE - 0.1}><Terrace from={0} to={60} y={0} front={130} back={12} /></group>}
      <Building make={wayIn} />
      <Building make={(m) => { base(m, "plum"); bell(m); wayOut(m); }} />
      <Building make={(m) => { dial(m); stair(m); }} layers={SEEN} />
      <Building make={(m) => m.arc({ at: [0, DIAL.y, DIAL.front - 0.04], inner: DIAL.inner, outer: DIAL.outer, from: 0, to: 180, depth: 0.04, paint: "sandstone" })} layers={THROWS} />
      <group ref={hand} position={NEEDLE.at}><Building make={needle} /></group>
      <group ref={skin} position={DRUM.at}><Building make={drum} /></group>
      <group ref={soft}><Building make={pillow} /></group>
      <Panes />
    </>
  );
}

/** A window for every test. Each knock on the drum runs through the house, and after the loudest one some lights go on. */
function Panes() {
  const all = useRef<THREE.Group>(null);
  // Windows lie flat in the wall: they throw no shadow of their own.
  useEffect(() => { all.current?.traverse((o) => o.layers.set(0)); }, []);
  return (
    <Pieces ref={all} count={PANES.length} place={(i, p) => {
      const u = along(), { r, a, awake, late } = PANES[i], blink = clamp(1 - Math.abs(struck(u) - (r - 2) / 21) / 0.085);
      p.position.set(Math.cos(a) * r, DIAL.y + Math.sin(a) * r, DIAL.front + 0.03);
      p.rotation.set(0, 0, a - Math.PI / 2);
      p.scale.set(0.29, 0.44 * (1 - 0.8 * blink), 0.03);
      p.paint = awake && (u - marks.wakes) * seconds > 0.12 + r / 21 + late * 0.9 ? "door" : "cobaltDeep";
    }} />
  );
}

/** The grains draw the heartbeat. A slow pulse draws its beats apart, a fast one crowds them, and every knock makes them jump. */
const apart = new THREE.Matrix4();
function draw(layout: Layout) {
  const night = world.night, i = night ? night.segments.findIndex((s) => s.station.slug === station.slug) : -1;
  if (!night || i < 0) return;
  const s = night.segments[i], next = night.segments[i + 1], p = world.progress, sky = lerp(s.start, s.end, station.formations![1].from);
  const after = next ? lerp(next.start, next.end, (next.station.formations?.[0] ?? { from: 0 }).from) : 2;
  // It is what the grains are on their way to, or what they have just left.
  const matrix = p >= s.start && p < sky ? grainUniforms.uTo.value : p >= sky && p < after ? grainUniforms.uFrom.value : null;
  if (!matrix) return;
  const wide = 1.75 * (0.56 / 1.75) ** heart.shown, high = 1 + 0.16 * Math.exp(-heart.since / 0.13), [dx, , dz] = RIGHT, [x, y, z] = LINE[layout].at;
  // Stretched along the line and upwards, around the middle of the line.
  apart.set(1 + (wide - 1) * dx * dx, 0, (wide - 1) * dx * dz, 0, 0, high, 0, 0, (wide - 1) * dx * dz, 0, 1 + (wide - 1) * dz * dz, 0, 0, 0, 0, 1);
  matrix.makeTranslation(s.at[0] + x, s.at[1] + y, s.at[2] + z).multiply(apart).multiply(back.makeTranslation(-x, -y, -z));
}
const back = new THREE.Matrix4();
