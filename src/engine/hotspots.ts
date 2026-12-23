// Moves the page's buttons onto the 3D things they belong to, once per drawn frame.
// The page loads this before the 3D, so it may take types from three.js but nothing else.
import type { PerspectiveCamera } from "three";
import type { Layout, V3 } from "./contract";
import type { Night, Place } from "./night";

export interface Spot { el: HTMLElement; station: string; at: Record<Layout, V3>; /** null for a pin: words that keep their own size. */ size: Record<Layout, [number, number]> | null; during: [number, number] }
export const hotspots = new Set<Spot>();

/** A point through the camera: where it lands on screen, -1 to 1, and how far away it is. */
function project({ matrixWorldInverse: { elements: a }, projectionMatrix: { elements: b } }: PerspectiveCamera, [x, y, z]: V3) {
  const vx = a[0] * x + a[4] * y + a[8] * z + a[12], vy = a[1] * x + a[5] * y + a[9] * z + a[13], vz = a[2] * x + a[6] * y + a[10] * z + a[14], w = b[3] * vx + b[7] * vy + b[11] * vz + b[15];
  return { x: (b[0] * vx + b[4] * vy + b[8] * vz + b[12]) / w, y: (b[1] * vx + b[5] * vy + b[9] * vz + b[13]) / w, far: Math.hypot(vx, vy, vz) };
}

export function placeHotspots(night: Night, place: Place, camera: PerspectiveCamera, width: number, height: number) {
  for (const s of hotspots) {
    const seg = place.segment, near = seg.station.slug === s.station && place.u >= s.during[0] && place.u <= s.during[1];
    if (!near) { if (!s.el.hidden) s.el.hidden = true; continue; }
    const at = s.at[night.layout], [w, h] = s.size?.[night.layout] ?? [0, 0];
    const v = project(camera, [at[0] + seg.at[0], at[1] + seg.at[1], at[2] + seg.at[2]]), scale = (camera.projectionMatrix.elements[5] * height) / 2 / v.far;
    if (!s.size) {
      const x = (v.x * 0.5 + 0.5) * width, y = (0.5 - v.y * 0.5) * height;
      if (s.el.hidden) s.el.hidden = false;
      s.el.style.setProperty("--unit", scale.toFixed(3));
      s.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      continue;
    }
    const x = (v.x * 0.5 + 0.5) * width, y = (0.5 - v.y * 0.5) * height, pw = Math.max(24, w * scale), ph = Math.max(24, h * scale);
    const seen = x > -pw / 2 && x < width + pw / 2 && y > -ph / 2 && y < height + ph / 2;
    if (s.el.hidden === seen) s.el.hidden = !seen;
    if (seen) { s.el.style.width = `${pw.toFixed(1)}px`; s.el.style.height = `${ph.toFixed(1)}px`; s.el.style.transform = `translate(${(x - pw / 2).toFixed(1)}px, ${(y - ph / 2).toFixed(1)}px)`; }
  }
}
