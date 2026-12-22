"use client";
// Puts a Mason's work in the world: painted, throwing and catching the one shadow.
import type { ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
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

/** Endless flat ground up to the horizon, so shadows have somewhere to fall. */
export function Ground({ y = 0, size = 400 }: { y?: number; size?: number }) {
  return <Building make={(m) => m.box({ at: [0, y - 0.5, 0], size: [size, 0.5, size], paint: "floor" })} deps={[y, size]} userData={{ floor: true }} />;
}
