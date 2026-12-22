"use client";
// Puts a Mason's work in the world: painted, throwing and catching the one shadow.
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CASTS_AND_SEEN } from "./Marble";
import * as THREE from "three";
import { Mason } from "./mason";
import { CASTS, lightAt, toon } from "./toon";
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
  return <Building make={(m) => m.box({ at: [0, y - 0.5, 0], size: [size, 0.5, size], paint: "floor" })} deps={[y, size]} />;
}

const UNSEEN = new THREE.Layers();
UNSEEN.set(CASTS);
const plate = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

/**
 * A building off stage: it throws a shadow but is never seen, the way a theatre hangs a plate in front of a lamp.
 * Draw the outline of the shade as it should fall on the plane z = 0 at one time of night. The plate is hung
 * between there and the light, so the shade then moves with the night like every other shadow.
 * It is only there from one time to another, because later in the night the light comes from elsewhere.
 */
export function Shade({ outline, time, during: [from, to], away = 210 }: { outline: [number, number][]; time: number; during: [number, number]; away?: number }) {
  const mesh = useRef<THREE.Mesh>(null), key = JSON.stringify(outline);
  const geometry = useMemo(() => {
    const at = lightAt(time).multiplyScalar(away);
    return new THREE.ShapeGeometry(new THREE.Shape((JSON.parse(key) as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y)))).translate(at.x, at.y, at.z);
  }, [key, time, away]);
  useEffect(() => { world.touch(); return () => geometry.dispose(); }, [geometry]);
  useFrame(() => { const t = world.place?.time ?? 0; if (mesh.current) mesh.current.visible = t >= from && t <= to; }, 2);
  return <mesh ref={mesh} geometry={geometry} material={plate} layers={UNSEEN} />;
}
