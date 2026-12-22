// The camera: a long lens, far away, almost flat. Keys say what must fit in the free part of the
// screen, and this works out the distance, so every shape of screen is framed on purpose.
import * as THREE from "three";
import type { CameraKey, V3 } from "./contract";
import { add3, clamp, lerp, lerp3, ramp, smooth } from "./math";
import type { Night, Place } from "./night";

export const FOV = 11;
const T = Math.tan((FOV * Math.PI) / 360);

export interface View {
  look: V3; yaw: number; pitch: number; distance: number;
  /** Where the look point lands on screen, -1 to 1 from the middle. */
  shift: [number, number];
  /** Height of the horizon on screen: 0 top, 1 bottom. */
  horizon: number;
  /** World size of the framed area, for the shadow. */
  radius: number;
}

/** The part of the screen that words leave free: middle and size, as fractions of the screen. */
function free(words: CameraKey["words"], tall: boolean) {
  if (words === "none") return { x: 0.5, y: tall ? 0.5 : 0.52, w: 0.94, h: 0.9 };
  if (tall) return { x: 0.5, y: 0.31, w: 0.96, h: 0.5 };
  return words === "right" ? { x: 0.3, y: 0.52, w: 0.54, h: 0.9 } : { x: 0.68, y: 0.52, w: 0.56, h: 0.9 };
}

function viewOf(key: CameraKey, at: V3, aspect: number): View {
  const q = new URLSearchParams(location.search), n = (k: string, d: number) => Number(q.get(k) ?? d); // DEBUG
  key = { ...key, yaw: n("yaw", key.yaw), pitch: n("pitch", key.pitch), horizon: n("hz", key.horizon ?? 0.8), look: [n("lx", key.look[0]), n("ly", key.look[1]), key.look[2]], fit: [n("fw", key.fit[0]), n("fh", key.fit[1])] }; // DEBUG
  const tall = aspect < 0.8, f = free(key.words ?? "left", tall);
  const distance = Math.max(key.fit[1] / (2 * T * f.h), key.fit[0] / (2 * T * aspect * f.w));
  return {
    look: add3(at, key.look), yaw: key.yaw, pitch: key.pitch, distance,
    shift: [f.x * 2 - 1, 1 - f.y * 2],
    horizon: key.horizon ?? 0.8,
    radius: Math.hypot(key.fit[0], key.fit[1]) * 0.62,
  };
}

/** The view at a place in the night. Never cuts: it glides from key to key, across stations too. */
export function viewAt(night: Night, place: Place, aspect: number, marble: V3): View {
  const { segment, u } = place, here = lerp(segment.start, segment.end, u);
  const keys = night.segments.slice(Math.max(0, segment.index - 1), segment.index + 2)
    .flatMap((s) => s.camera.map((key) => ({ p: lerp(s.start, s.end, key.at), key, at: s.at })));
  const next = keys.findIndex((k) => k.p > here);
  const after = next < 0 ? keys[keys.length - 1] : keys[next], before = next < 0 ? after : keys[Math.max(0, next - 1)];
  const t = before === after ? 0 : smooth(0, 1, ramp(before.p, after.p, here));
  const a = viewOf(before.key, before.at, aspect), b = viewOf(after.key, after.at, aspect);
  const follow = lerp(before.key.follow ?? 0, after.key.follow ?? 0, t);
  return {
    look: lerp3(lerp3(a.look, b.look, t), marble, follow),
    yaw: lerp(a.yaw, b.yaw, t), pitch: lerp(a.pitch, b.pitch, t),
    distance: Math.exp(lerp(Math.log(a.distance), Math.log(b.distance), t)),
    shift: [lerp(a.shift[0], b.shift[0], t), lerp(a.shift[1], b.shift[1], t)],
    horizon: lerp(a.horizon, b.horizon, t), radius: lerp(a.radius, b.radius, t),
  };
}

const eye = new THREE.Vector3(), look = new THREE.Vector3();
export function aim(camera: THREE.PerspectiveCamera, v: View, aspect: number) {
  const yaw = (v.yaw * Math.PI) / 180, pitch = (v.pitch * Math.PI) / 180;
  look.set(...v.look);
  eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(v.distance).add(look);
  camera.position.copy(eye);
  camera.lookAt(look);
  camera.fov = FOV;
  camera.aspect = aspect;
  camera.near = clamp(v.distance - 160, 2, 1e4);
  camera.far = v.distance + 420;
  camera.updateProjectionMatrix();
  // Slide the picture sideways instead of turning the camera, the way architecture is photographed.
  camera.projectionMatrix.elements[8] = -v.shift[0];
  camera.projectionMatrix.elements[9] = -v.shift[1];
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
}

/** A plane that fills the sky, far behind everything: x and y from -1 to 1 cover the sky on screen. */
export function skyPlane(camera: THREE.PerspectiveCamera, v: View, out: THREE.Matrix4) {
  const d = v.distance + 300, hh = T * d, hw = hh * camera.aspect, top = 1, bottom = 1 - 2 * clamp(v.horizon, 0.25, 1);
  const mid = (top + bottom) / 2, half = (top - bottom) / 2;
  const e = camera.matrixWorld.elements;
  const right = [e[0], e[1], e[2]], upward = [e[4], e[5], e[6]], back = [e[8], e[9], e[10]];
  const cx = -v.shift[0] * hw, cy = (mid - v.shift[1]) * hh;
  const o = [0, 1, 2].map((i) => e[12 + i] - back[i] * d + right[i] * cx + upward[i] * cy);
  return out.set(
    right[0] * hw, upward[0] * hh * half, back[0], o[0],
    right[1] * hw, upward[1] * hh * half, back[1], o[1],
    right[2] * hw, upward[2] * hh * half, back[2], o[2],
    0, 0, 0, 1,
  );
}
