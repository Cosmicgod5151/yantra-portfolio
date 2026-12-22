// The camera: a long lens, far away, almost flat. Keys say what must fit in the free part of the
// screen, and this works out the distance, so every shape of screen is framed on purpose.
import * as THREE from "three";
import type { CameraKey, V3 } from "./contract";
import { STAGE, groundLine } from "./frame";
import { add3, clamp, lerp, lerp3, ramp, smooth } from "./math";
import type { Night, Place } from "./night";

export const FOV = 11;
const T = Math.tan((FOV * Math.PI) / 360);
const rad = (degrees: number) => (degrees * Math.PI) / 180;
/** How far away the camera is when one unit of the world is this many CSS pixels high. */
export const distanceFor = (unit: number, height: number) => height / (2 * T * unit);

export interface View {
  look: V3; yaw: number; pitch: number; distance: number;
  /** Where the look point lands on screen, -1 to 1 from the middle. */
  shift: [number, number];
  /** Height of the horizon on screen: 0 top, 1 bottom. */
  horizon: number;
  /** World points the shadow has to reach, and the ones around the part where it has to be sharpest. */
  cover: V3[];
  fine: V3[];
  /** 0 turns the camera towards the point, 1 slides it there and keeps it square to the front. */
  square: number;
}

/** The part of the screen that words leave free: middle and size, as fractions of the screen. */
function free(words: CameraKey["words"], tall: boolean, height: number) {
  if (words === "none") return { x: 0.5, y: tall ? 0.5 : 0.52, w: 0.94, h: 0.9 };
  if (words === "below") {
    const layout = tall ? "tall" : "wide", a = STAGE[layout], ground = groundLine(layout, height);
    return { x: (a.left + a.right) / 2, y: (a.top + ground) / 2, w: a.right - a.left, h: ground - a.top };
  }
  if (tall) return { x: 0.5, y: 0.31, w: 0.96, h: 0.5 };
  return words === "right" ? { x: 0.3, y: 0.52, w: 0.54, h: 0.9 } : { x: 0.68, y: 0.52, w: 0.56, h: 0.9 };
}

const ball = (middle: V3, r: number) => [-1, 1].flatMap((s): V3[] => [[s * r, 0, 0], [0, s * r, 0], [0, 0, s * r]]).map((p) => add3(middle, p));

function viewOf(key: CameraKey, at: V3, aspect: number, height: number): View {
  const tall = aspect < 0.8, f = free(key.words ?? "left", tall, height), corner = key.words === "below";
  const distance = Math.max(key.fit[1] / (2 * T * f.h), key.fit[0] / (2 * T * aspect * f.w));
  const look = add3(at, key.look), x = corner ? f.x - f.w / 2 : f.x, y = corner ? f.y + f.h / 2 : f.y;
  const rise = Math.tan(rad(key.pitch)) / Math.cos(rad(key.yaw));
  return {
    look, yaw: key.yaw, pitch: key.pitch, distance, square: key.square ?? 0,
    shift: [x * 2 - 1, 1 - y * 2],
    horizon: key.ground === undefined ? key.horizon ?? 0.8 : y - (rise * key.ground) / (distance + key.ground) / (2 * T),
    cover: key.cover ? key.cover.map((p) => add3(at, p)) : ball(corner ? add3(look, [key.fit[0] / 2, key.fit[1] / 2, 0]) : look, Math.hypot(...key.fit) * 0.84),
    fine: key.fine?.map((p) => add3(at, p)) ?? [],
  };
}

/** The view at a place in the night. Never cuts: it glides from key to key, across stations too. height is the screen's, in CSS pixels. */
export function viewAt(night: Night, place: Place, aspect: number, marble: V3, height = 900): View {
  const { segment, u } = place, here = lerp(segment.start, segment.end, u);
  const keys = night.segments.slice(Math.max(0, segment.index - 1), segment.index + 2)
    .flatMap((s) => s.camera.map((key) => ({ p: lerp(s.start, s.end, key.at), key, at: s.at })));
  const next = keys.findIndex((k) => k.p > here);
  const after = next < 0 ? keys[keys.length - 1] : keys[next], before = next < 0 ? after : keys[Math.max(0, next - 1)];
  const t = before === after ? 0 : smooth(0, 1, ramp(before.p, after.p, here));
  const a = viewOf(before.key, before.at, aspect, height), b = viewOf(after.key, after.at, aspect, height);
  const follow = lerp(before.key.follow ?? 0, after.key.follow ?? 0, t);
  return {
    look: lerp3(lerp3(a.look, b.look, t), marble, follow),
    yaw: lerp(a.yaw, b.yaw, t), pitch: lerp(a.pitch, b.pitch, t),
    distance: Math.exp(lerp(Math.log(a.distance), Math.log(b.distance), t)),
    shift: [lerp(a.shift[0], b.shift[0], t), lerp(a.shift[1], b.shift[1], t)],
    horizon: lerp(a.horizon, b.horizon, t), cover: before === after ? a.cover : [...a.cover, ...b.cover], fine: t < 0.5 ? a.fine : b.fine, square: lerp(a.square, b.square, t),
  };
}

const eye = new THREE.Vector3(), look = new THREE.Vector3(), seen = new THREE.Vector3();
export function aim(camera: THREE.PerspectiveCamera, v: View, aspect: number) {
  const yaw = rad(v.yaw), pitch = rad(v.pitch);
  look.set(...v.look);
  // Turned, the camera is v.distance away. Square, it is v.distance in front, so sizes stay the same.
  const away = v.distance * lerp(1, 1 / (Math.cos(yaw) * Math.cos(pitch)), v.square);
  eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(away).add(look);
  camera.position.copy(eye);
  camera.rotation.set(-pitch * (1 - v.square), yaw * (1 - v.square), 0, "YXZ");
  camera.fov = FOV;
  camera.aspect = aspect;
  camera.near = clamp(v.distance - 160, 2, 1e4);
  camera.far = v.distance + 420;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // Slide the picture instead of turning the camera, the way architecture is photographed,
  // until the point we look at lands where the view wants it.
  const p = camera.projectionMatrix.elements;
  seen.copy(look).applyMatrix4(camera.matrixWorldInverse);
  p[8] = (p[0] * seen.x) / -seen.z - v.shift[0];
  p[9] = (p[5] * seen.y) / -seen.z - v.shift[1];
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** A plane that fills the sky, far behind everything: x and y from -1 to 1 cover the sky on screen. */
export function skyPlane(camera: THREE.PerspectiveCamera, v: View, out: THREE.Matrix4) {
  const d = v.distance + 300, hh = T * d, hw = hh * camera.aspect, top = 1, bottom = 1 - 2 * clamp(v.horizon, 0.25, 1);
  const mid = (top + bottom) / 2, half = (top - bottom) / 2, slide = camera.projectionMatrix.elements;
  const e = camera.matrixWorld.elements;
  const right = [e[0], e[1], e[2]], upward = [e[4], e[5], e[6]], back = [e[8], e[9], e[10]];
  const cx = slide[8] * hw, cy = (mid + slide[9]) * hh;
  const o = [0, 1, 2].map((i) => e[12 + i] - back[i] * d + right[i] * cx + upward[i] * cy);
  return out.set(
    right[0] * hw, upward[0] * hh * half, back[0], o[0],
    right[1] * hw, upward[1] * hh * half, back[1], o[1],
    right[2] * hw, upward[2] * hh * half, back[2], o[2],
    0, 0, 0, 1,
  );
}
