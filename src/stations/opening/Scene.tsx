"use client";
// The opening: eight buildings that spell his name, the star about to fall on the first, and the great arc.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { CASTS } from "@/engine/toon";
import { RADIUS, sink } from "@/engine/track";
import { world } from "@/engine/world";
import { greatArc } from "./arc";
import { letters } from "./hand";
import { BUILD } from "./letters";
import { ARC, CATCH, GIVE_WAY, PLAZA, PLOTS, SETTLE } from "./plan";

/**
 * The shadow is drawn like the rest of the poster: each letter throws the shadow of its front wall alone, so
 * light still comes through every opening and the ground spells the name again.
 */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);

const PAINT = ["cobalt", "bone", "plum", "mint", "brick", "bone", "cobalt", "mint"] as const;

export default function Scene({ layout }: StationProps) {
  const steps = useRef<(THREE.Group | null)[]>([]), ring = useRef<THREE.Group>(null), way = useRef<THREE.Group>(null), tall = layout === "tall";
  // A letter gives way under the marble, and again when somebody presses it.
  useFrame(() => {
    const place = world.place;
    if (place?.segment.station.slug !== "opening") return;
    const { notes, seconds } = place.segment;
    steps.current.forEach((g, i) => { if (g) g.position.y = sink((place.u - notes[i].at) * seconds, GIVE_WAY) + letters.depth(i, 0.55); });
    // So do the arc and the channel, a little.
    if (ring.current) ring.current.position.y = sink((place.u - notes[8].at) * seconds, SETTLE);
    if (way.current) way.current.position.y = sink((place.u - notes[9].at) * seconds, SETTLE);
  }, 5);
  return (
    <>
      {/* The first terrace ends in a cliff just after the channel. The well is cut into it. */}
      <Terrace from={-160} to={(tall ? CATCH.near : CATCH.wide).x + 14.5} y={0} front={tall ? 130 : 80} back={-32} drop={140} />
      {tall && <Plaza />}
      {PLOTS[layout].map((p, i) => (
        <group key={layout + i} name={`letter-${i}`} ref={(g) => { steps.current[i] = g; }}>
          <Building make={(m) => BUILD[p.letter](m, p, PAINT[i])} layers={SEEN} />
          <Building make={(m) => BUILD[p.letter](m, { ...p, d: 0.04 }, PAINT[i], true)} layers={THROWS} />
        </group>
      ))}
      {/* On a phone a far-off arc closes the first picture; the marble's own arc stands to the right, out of sight. */}
      {(tall ? [ARC.tall, ARC.near] : [ARC.wide]).map((arc, i) => (
        <group key={layout + i} ref={arc === ARC.tall ? undefined : ring}>
          <Building make={(m) => greatArc(m, arc, arc === ARC.tall ? PLAZA.high : 0)} layers={SEEN} />
          <Building make={(m) => greatArc(m, arc, arc === ARC.tall ? PLAZA.high : 0, true)} layers={THROWS} />
        </group>
      ))}
      <group ref={way}><WayOut {...(tall ? CATCH.near : CATCH.wide)} /></group>
      {!tall && <Horizon />}
    </>
  );
}

/** A long arcade far off on the plain, square to our view: the aqueducts the marble will ride later. */
function Horizon() {
  return (
    <Building layers={SEEN} make={(m) => {
      const yaw = (25 * Math.PI) / 180, n = 26, arch = 2.1, pier = 0.75, high = 3.9, s = new THREE.Shape();
      s.moveTo(0, 0);
      for (let i = 0; i < n; i++) {
        const x = pier + i * (arch + pier);
        s.lineTo(x, 0).lineTo(x, high - 1 - arch / 2).absarc(x + arch / 2, high - 1 - arch / 2, arch / 2, Math.PI, 0, true).lineTo(x + arch, 0);
      }
      const end = pier + n * (arch + pier);
      s.lineTo(end, 0).lineTo(end, high).lineTo(0, high).lineTo(0, 0);
      m.slab({ at: [56 * Math.cos(yaw) + 8, 0, -56 * Math.sin(yaw) - 11], shape: s, depth: 0.9, curve: 8, paint: "distant", turn: 25 });
    }} />
  );
}

/** A low wall with a channel on top catches the marble after its jump and leads it to the edge of the terrace. */
function WayOut({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <Building deps={[x, y, z]} make={(m) => {
      m.channel({ points: [[x - 1, y + 0.25, z], [x + 3, y, z], [x + 12, y - 0.3, z]], radius: RADIUS, paint: "sandstone" });
      m.box({ at: [x + 5.5, 0, z], size: [13, y - RADIUS - 0.4, 2.4], paint: "sandstone" });
      m.box({ at: [x + 5.5, 0, z], size: [14.4, 0.5, 3.8], paint: "brick" });
      for (let i = 0; i < 3; i++) m.door({ at: [x + 1.5 + i * 4, 0.5, z + 1.2], size: [0.6, 1.1] });
    }} />
  );
}

/** On a phone: the upper plaza and the giant steps down from it. */
function Plaza() {
  return (
    <Building userData={{ floor: true }} make={(m) => {
      const { high, edge, steps, tread } = PLAZA, wide = 260, far = 130;
      for (let i = 0; i < steps; i++) m.box({ at: [-100, 0, edge - tread * (i + 0.5)], size: [wide, (high * (i + 1)) / steps, tread], paint: "floor" });
      // Only the top: its side would cut a stripe through the sky once the camera has moved on.
      m.add(new THREE.PlaneGeometry(wide, far).rotateX(-Math.PI / 2).translate(-100, high, edge - tread * steps - far / 2), "floor");
    }} />
  );
}
