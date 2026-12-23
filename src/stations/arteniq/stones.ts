// The buildings of the sundial.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import { DIAL, FLOOR, GNOMON, HOUSE, KEYS, SCREEN, TOWER, X, angleOf, onDial, toward } from "./plan";

const DEG = Math.PI / 180;
/** Turns a thing that looks to the front (z) so that it looks out from the dial in this direction. */
export const facing = (deg: number) => { const [x, z] = toward(deg); return Math.atan2(x, z) / DEG; };
const STEP = angleOf(1) - angleOf(0);

export function dial(m: Mason) {
  const h = DIAL.y - FLOOR;
  m.drum({ at: [X, FLOOR, 0], radius: DIAL.edge + 1.7, height: 0.55, paint: "brick", sides: 128 });
  m.drum({ at: [X, FLOOR + 0.55, 0], radius: DIAL.outer, height: h - 0.55 - 0.7, paint: "mint", sides: 128 });
  // The face, a step above the ring that the keys lie in.
  m.drum({ at: [X, DIAL.y - 0.7, 0], radius: DIAL.face, height: 0.75, paint: "bone", sides: 128 });
  // Behind, where there are no keys, the rim is closed.
  const back = new THREE.Shape(), a = (angleOf(KEYS - 1) + STEP / 2 + 0.3) * DEG, b = (360 + angleOf(0) - STEP / 2 - 0.3) * DEG;
  back.absarc(0, 0, DIAL.outer, a, b, false).absarc(0, 0, DIAL.inner, b, a, true);
  m.add(new THREE.ExtrudeGeometry(back, { depth: 0.75, bevelEnabled: false, curveSegments: 48 }).applyMatrix4(flat()), "mint", new THREE.Matrix4().setPosition(X, DIAL.y - 0.7, 0));
  // Under every key a small lit opening, like the holes along the edge of a film.
  for (let k = 0; k < KEYS; k++) {
    const d = angleOf(k);
    m.door({ at: onDial(d, DIAL.outer + 0.02, FLOOR + 0.55), size: [0.72, 1.45], turn: facing(d) });
    // And a line on the face that points at it.
    const long = k % 6 === 0 || k === KEYS - 1 ? 2.3 : 1.1, r = DIAL.face - 0.35 - long / 2;
    m.add(new THREE.PlaneGeometry(0.2, long).rotateX(-Math.PI / 2), "line", new THREE.Matrix4().makeRotationY(facing(d) * DEG).setPosition(...onDial(d, r, DIAL.y + 0.08)));
  }
}
/** Lays a shape drawn as (right, towards us) flat on the ground, seen from our side. */
function flat() {
  const [lx, lz] = toward(0), [fx, fz] = toward(90);
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(lx, 0, lz), new THREE.Vector3(fx, 0, fz), new THREE.Vector3(0, 1, 0));
}
/** One key: a stone tile, cut to the curve. Its top is at 0. It lies where the first key lies. */
export function key() {
  const s = new THREE.Shape(), half = (STEP / 2 - 0.32) * DEG;
  s.absarc(0, 0, DIAL.outer + 0.25, Math.PI / 2 - half, Math.PI / 2 + half, false).absarc(0, 0, DIAL.inner, Math.PI / 2 + half, Math.PI / 2 - half, true);
  return new THREE.ExtrudeGeometry(s, { depth: 0.75, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.75).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
}

export function gnomon(m: Mason) {
  const { long, high, thick } = GNOMON, y = DIAL.y + 0.05;
  m.stairs({ at: [X - long / 2, y, 0], size: [long, high, thick], steps: 17, paint: "marigold" });
  for (let i = 0; i < 3; i++) m.door({ at: [X - 1.35 - i * 1.95, y, thick / 2], size: [0.8, [3.7, 2.6, 1.5][i]], paint: "ink" });
}

/** The shadow is drawn cleaner than life: the gnomon throws the shadow of its point alone, narrow like a clock's hand. */
export function hand(m: Mason) {
  const { high } = GNOMON, y = DIAL.y + 0.05;
  m.add(new THREE.CylinderGeometry(0.16, 1.15, high, 4).translate(0, high / 2, 0), "marigold", new THREE.Matrix4().setPosition(X - 0.5, y, 0));
}

export function house(m: Mason) {
  const { x, front, deep, w, h } = HOUSE, low = SCREEN.y - FLOOR, z = front - deep / 2;
  m.box({ at: [x, FLOOR, z], size: [w, h, deep], paint: "cobalt" });
  m.box({ at: [x, FLOOR, front + 0.5], size: [w + 0.8, 0.7, 2.2], paint: "brick" });
  m.box({ at: [x + 0.2, FLOOR + h, z], size: [w + 0.4, 0.7, deep + 1], paint: "bone" });
  // The frame round the screen.
  m.box({ at: [x, SCREEN.y - 0.4, front], size: [SCREEN.w + 0.8, SCREEN.h + 0.8, 0.16], paint: "ink" });
  for (let i = 0; i < 12; i++) m.door({ at: [x + (i - 5.5) * 2.85, FLOOR + 0.7, front], size: [1.5, low - 2.4] });
  // Steps down its right end, for whoever changes the reels.
  for (let i = 0; i < 5; i++) m.add(new THREE.PlaneGeometry(0.5, 1.6).rotateY(Math.PI / 2), i % 2 ? "ink" : "door", new THREE.Matrix4().setPosition(x + w / 2 + 0.03, FLOOR + 4 + i * 4, z));
  // The fin: a tall blade of plum with a row of small lights.
  const t = TOWER, tz = z + 0.6, face = tz + (deep + 1.2) / 2;
  m.box({ at: [t.x, FLOOR, tz], size: [t.w, t.h, deep + 1.2], paint: "plum" });
  m.box({ at: [t.x, FLOOR, tz + 0.5], size: [t.w + 0.7, 0.7, deep + 2.2], paint: "brick" });
  m.box({ at: [t.x, FLOOR + t.h, tz], size: [t.w + 0.7, 0.55, deep + 1.9], paint: "bone" });
  m.door({ at: [t.x, FLOOR + 0.7, face], size: [0.95, 2] });
  for (let i = 0; i < 7; i++) m.add(new THREE.PlaneGeometry(0.4, 1.4), i % 3 === 1 ? "ink" : "door", new THREE.Matrix4().setPosition(t.x, FLOOR + 5 + i * 3.1, face + 0.03));
}
