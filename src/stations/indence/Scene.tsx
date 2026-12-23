"use client";
// The stepped well: the rim, seven landings with an instrument on each, the water, and the plain it opens onto.
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { Layout, StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { CASTS } from "@/engine/toon";
import { RADIUS } from "@/engine/track";
import { world } from "@/engine/world";
import { Benchmark } from "./Benchmark";
import { Arcade, Carried } from "./Carry";
import { Cues } from "./Cues";
import { Drawing } from "./Drawing";
import { Gate } from "./Gate";
import { rock, well } from "./masonry";
import { PLAN, type Plan } from "./plan.mjs";
import { Scales } from "./Scales";
import { Score } from "./Score";
import { Search } from "./Search";
import { Shelf } from "./Shelf";
import { Slots } from "./Slots";
import { Tablet } from "./Tablet";
import { useWell } from "./use";
import { Water, quay } from "./Water";

/** The walls throw no shadow of their own: light comes from behind them, and every floor would be dark. */
const SEEN = new THREE.Layers();
/** Stands an instrument on its landing. On a phone the words lie on the wall below, so the instrument two levels down waits out of sight until the marble has moved on. */
function At({ k, p, layout, children }: { k: number; p: Plan; layout: Layout; children: ReactNode }) {
  const group = useRef<THREE.Group>(null), throws = useRef(true);
  useWell(layout, (u, m) => {
    // Once the marble is well below, this level's shadow no longer falls on the ones under it.
    const cast = u < 0.044 || u < m["out" + k] + 0.02;
    if (cast !== throws.current) { throws.current = cast; group.current!.traverse((o) => { if (cast) o.layers.enable(CASTS); else o.layers.disable(CASTS); }); }
    group.current!.visible = layout === "wide" || k < 2 || u < 0.044 || u > (m["out" + (k - 2)] + m["in" + (k - 1)]) / 2;
  });
  return <group ref={group} position={p.stand(k)}>{children}</group>;
}

export default function Scene({ layout }: StationProps) {
  const p = PLAN[layout];
  return (
    <>
      <Building layers={SEEN} userData={{ floor: true }} deps={[p]} make={(m) => rock(m, p)} />
      <Building layers={SEEN} deps={[p]} make={(m) => { well(m, p, layout === "tall"); quay(m, p); }} />
      <Rim layout={layout}><Channels p={p} /><Arcade /></Rim>
      <Levels p={p} layout={layout} />
      <Water layout={layout} />
      <Score layout={layout} />
      <Carried layout={layout} />
      <Cues layout={layout} />
      <Near />
      <Terrace from={p.left[0]} to={p.out[0] + 2.5} y={p.plain} front={112} back={46} drop={60} />
      {/* The ground under the towers catches their shadows. Only a top: a side would stand like a wall behind the next station. */}
      <Building layers={SEEN} userData={{ floor: true }} deps={[p]} make={(m) => m.add(new THREE.PlaneGeometry(p.out[0] - 24, 24).rotateX(-Math.PI / 2).translate((p.out[0] - 24) / 2, p.plain, 34.02), "floor")} />
    </>
  );
}

function Levels({ p, layout }: { p: Plan; layout: Layout }) {
  return (
    <>
      <At k={1} p={p} layout={layout}><Gate layout={layout} /></At>
      <At k={2} p={p} layout={layout}><Slots layout={layout} /></At>
      <At k={3} p={p} layout={layout}><Search layout={layout} /></At>
      <At k={4} p={p} layout={layout}><Shelf layout={layout} /><Benchmark /></At>
      <At k={5} p={p} layout={layout}><Drawing /></At>
      <At k={6} p={p} layout={layout}><Tablet layout={layout} /></At>
      <At k={7} p={p} layout={layout}><Scales layout={layout} /></At>
    </>
  );
}

/** Near the end of the opening our white rim slides behind the dial's labels. Then they need the dark ground too. */
function Near() {
  useFrame(() => {
    const at = world.place, root = document.documentElement, near = at?.segment.station.slug === "opening" && at.u > 0.66;
    if (near !== (root.dataset.well === "near")) { if (near) root.dataset.well = "near"; else delete root.dataset.well; }
  }, 4);
  useEffect(() => () => { delete document.documentElement.dataset.well; }, []);
  return null;
}

/** What stands on the rim throws its shadow only while we are up there. */
function Rim({ layout, children }: { layout: Layout; children: ReactNode }) {
  const group = useRef<THREE.Group>(null), throws = useRef(true);
  useWell(layout, (u, m) => {
    const cast = u < m.in1 || u > m.quay + 0.03;
    if (cast !== throws.current) { throws.current = cast; group.current!.traverse((o) => { if (cast) o.layers.enable(CASTS); else o.layers.disable(CASTS); }); }
  });
  return <group ref={group}>{children}</group>;
}

/** The channel that brings the marble in along the rim, and the one that leads it out over the plain. */
function Channels({ p }: { p: Plan }) {
  const end = p.left[1] - 3, [ox, oy, oz] = p.out, from = p.right[1] + 7, low = oy - RADIUS - 0.41 - p.plain;
  return (
    <Building deps={[p]} make={(m) => {
      m.channel({ points: [[0, 0, 0], [8, -0.15, 0], [15, -0.3, 0], [end, -0.5, 0]], radius: RADIUS, paint: "sandstone" });
      m.box({ at: [end / 2, p.rim, 0], size: [end, 1.12, 2.4], paint: "sandstone" });
      m.channel({ points: [[from, p.floor(8) + RADIUS - 0.2, oz], [ox - 40, oy + 0.3, oz], [ox - 14, oy + 0.1, oz], [ox, oy, oz]], radius: RADIUS, paint: "sandstone" });
      m.box({ at: [(from + ox) / 2, p.plain, oz], size: [ox - from, low, 2.4], paint: "sandstone" }).box({ at: [(from + ox) / 2, p.plain, oz], size: [ox - from + 1.4, 0.5, 3.8], paint: "brick" });
      for (let x = from + 4; x < ox - 2; x += 4) m.door({ at: [x, p.plain + 0.5, oz + 1.2], size: [0.6, 1.1] });
    }} />
  );
}
