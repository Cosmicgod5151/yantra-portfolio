"use client";
// Puts a Mason's work in the world: painted, throwing and catching the one shadow.
import type { ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { CASTS_AND_SEEN } from "./Marble";
import { Mason } from "./mason";
import { toon } from "./toon";
import { world } from "./world";

type Props = Omit<ThreeElements["mesh"], "geometry" | "material"> & {
  /** Called once. Everything added to the mason becomes one shape. */
  make: (m: Mason) => void;
  /** Rebuild when these change. */
  deps?: unknown[];
};

export function Building({ make, deps = [], ...props }: Props) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometry = useMemo(() => { const m = new Mason(); make(m); return m.build(); }, deps);
  useEffect(() => { world.touch(); return () => geometry.dispose(); }, [geometry]);
  return <mesh geometry={geometry} material={toon} layers={CASTS_AND_SEEN} {...props} />;
}

/** Seen, but throws no shadow: a terrace would darken everything on the lower ones beside it. */
const GROUND = new THREE.Layers();

/** Endless flat ground up to the horizon, so shadows have somewhere to fall. */
export function Ground({ y = 0, size = 400 }: { y?: number; size?: number }) {
  return <Building make={(m) => m.box({ at: [0, y - 0.5, 0], size: [size, 0.5, size], paint: "floor" })} deps={[y, size]} userData={{ floor: true }} />;
}

/**
 * The ground a station stands on: the flat top of a huge block. The night is one giant staircase of
 * these. The top has the same colour as the plain behind it, so it seems to run on to the horizon;
 * in front and at the ends it drops away as a cliff.
 */
export function Terrace({ from, to, y, front, back = -14, drop = 90, make }: {
  /** Left and right ends, and the floor's height, in station units. */
  from: number; to: number; y: number;
  /** How far it comes towards us, and how far it goes back. Keep the back close behind your buildings: the plain
      beyond has the same colour, and a deep terrace would stand like a wall beside the next, lower station. */
  front: number; back?: number;
  /** Height of the cliff. */
  drop?: number;
  /** Add doors, stairs or ledges to the cliff in the same draw call. */
  make?: (m: Mason) => void;
}) {
  return (
    <Building userData={{ floor: true }} layers={GROUND} deps={[from, to, y, front, back, drop]} make={(m) => {
      m.box({ at: [(from + to) / 2, y - drop, (front + back) / 2], size: [to - from, drop, front - back], paint: "floor" });
      make?.(m);
    }} />
  );
}
