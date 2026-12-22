"use client";
// Many small things in one draw call: fifty passages, forty questions, a flight of coins.
// Each frame that something changed, place() says where every piece is.
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { CASTS_AND_SEEN } from "./Marble";
import { paintIndex, type Paint } from "./palette";
import { toon } from "./toon";
import { world } from "./world";

export interface Piece {
  position: THREE.Vector3;
  /** Turn in radians. */
  rotation: THREE.Euler;
  scale: THREE.Vector3;
  paint: Paint;
}
type Shape = "tile" | "ball" | "disc" | THREE.BufferGeometry;

/** A copy of the toon material that takes its paint from each piece. */
const pieceMaterial = toon.clone();
pieceMaterial.uniforms = toon.uniforms;
pieceMaterial.defines = { PIECES: "" };

const SHAPES: Record<string, () => THREE.BufferGeometry> = {
  tile: () => new THREE.BoxGeometry(1, 1, 1),
  ball: () => new THREE.SphereGeometry(0.5, 20, 14),
  disc: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 28),
};

export function Pieces({ count, shape = "tile", place, ...props }: Omit<ThreeElements["group"], "children"> & {
  count: number; shape?: Shape;
  /** Fill in piece i. Return false to hide it. Reads world.place and signals; never sets React state. */
  place: (i: number, piece: Piece) => boolean | void;
}) {
  const mesh = useMemo(() => {
    const g = typeof shape === "string" ? SHAPES[shape]() : shape.clone();
    g.setAttribute("paint", new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
    const m = new THREE.InstancedMesh(g, pieceMaterial, count);
    m.frustumCulled = false;
    m.layers.mask = CASTS_AND_SEEN.mask;
    return m;
  }, [count, shape]);
  useEffect(() => () => { mesh.geometry.dispose(); mesh.dispose(); }, [mesh]);
  const one = useMemo(() => ({ position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3(1, 1, 1), paint: "bone" as Paint }), []);
  const state = useMemo(() => ({ progress: -1, changes: -1, clock: -1, m: new THREE.Matrix4(), q: new THREE.Quaternion() }), []);
  useFrame(() => {
    if (state.progress === world.progress && state.changes === world.changes && state.clock === world.clock) return;
    Object.assign(state, { progress: world.progress, changes: world.changes, clock: world.clock });
    const paint = mesh.geometry.attributes.paint as THREE.InstancedBufferAttribute;
    for (let i = 0; i < count; i++) {
      one.position.set(0, 0, 0); one.rotation.set(0, 0, 0); one.scale.set(1, 1, 1); one.paint = "bone";
      if (place(i, one) === false) one.scale.setScalar(0);
      mesh.setMatrixAt(i, state.m.compose(one.position, state.q.setFromEuler(one.rotation), one.scale));
      paint.setX(i, paintIndex(one.paint));
    }
    mesh.instanceMatrix.needsUpdate = true;
    paint.needsUpdate = true;
  }, 5);
  return <group {...props}><primitive object={mesh} /></group>;
}
