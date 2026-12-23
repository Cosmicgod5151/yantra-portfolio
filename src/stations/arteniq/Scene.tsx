"use client";
// A sundial as big as a square, with 24 keys, and a picture house behind it.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { Pieces } from "@/engine/Pieces";
import { guide } from "@/engine/Marble";
import { CASTS } from "@/engine/toon";
import { sink, RADIUS } from "@/engine/track";
import { world } from "@/engine/world";
import { WAY_IN, outFrom } from "@/instruments/plans";
import { letGo, takeLight } from "./light";
import { DIAL, FLOOR, HOUSE, JOURNEY, KEYS, OUT, X, angleOf, frameAt, pressed } from "./plan";
import { Screen } from "./Screen";
import { dial, facing, gnomon, hand, house, key } from "./stones";

const { marks, seconds } = JOURNEY, FIRST = outFrom("dial");
/** The house is seen but throws no shadow: it would lie across the dial and drown the one that counts. */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);

export default function Scene({ layout }: StationProps) {
  const tile = useMemo(key, []);
  useEffect(() => {
    // On the dial only the gnomon's shadow counts, so the marble throws none there.
    guide.arteniq = (m, u) => { if (u > marks.lands && u < marks.done) m.casts = false; };
    return () => { delete guide.arteniq; letGo(); };
  }, []);
  useFrame(takeLight, -5);
  return (
    <>
      <Terrace from={36} to={OUT.to + 2.5} y={FLOOR} front={layout === "tall" ? 130 : 70} back={HOUSE.front - HOUSE.deep - 1.5} />
      <Building make={(m) => {
        m.aqueduct({ points: WAY_IN, radius: RADIUS, ground: FLOOR, paint: "sandstone", span: 8, thick: 2.4 });
        const { to, y } = OUT, long = to - FIRST;
        m.channel({ points: [[FIRST - 1, y + 0.2, 0], [FIRST + 6, y - 0.1, 0], [to, y - 0.3, 0]], radius: RADIUS, paint: "sandstone" });
        m.box({ at: [FIRST + long / 2 - 0.5, FLOOR, 0], size: [long + 1, y - FLOOR - RADIUS - 0.4, 2.4], paint: "sandstone" });
        m.box({ at: [FIRST + long / 2 - 0.5, FLOOR, 0], size: [long + 2, 0.5, 3.8], paint: "brick" });
        for (let i = 0; i < 3; i++) m.door({ at: [FIRST + 2 + i * 4.4, FLOOR + 0.5, 1.2], size: [0.6, 1.1] });
      }} />
      <Building make={dial} />
      <Building make={gnomon} layers={SEEN} />
      <Building make={hand} layers={THROWS} />
      <Building make={house} layers={SEEN} />
      <Screen />
      <Pieces count={KEYS} shape={tile} place={(k, p) => {
        const place = world.place, here = place?.segment.station.slug === "arteniq", u = here ? place.u : 0;
        p.position.set(X, DIAL.y - pressed(k, u) + (k ? 0 : sink((u - marks.lands) * seconds, 0.4)), 0);
        p.rotation.set(0, (facing(angleOf(k)) * Math.PI) / 180, 0);
        p.paint = here && u > marks.lands && u < marks.done && frameAt(u) === k ? "marigold" : "sandstone";
      }} />
    </>
  );
}
