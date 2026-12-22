// Builds architecture. Add shapes, then build() gives one geometry for the toon material:
// a whole building, or a whole station, in a single draw call.
//
// Every "at" is the middle of the shape's base, so y is always the floor it stands on.
import * as THREE from "three";
import type { V3 } from "./contract";
import { paintIndex, type Paint } from "./palette";

const up = new THREE.Vector3(0, 1, 0);

interface Placed { at: V3; paint: Paint; /** Degrees around the vertical. */ turn?: number }

export class Mason {
  private position: number[] = [];
  private normal: number[] = [];
  private paint: number[] = [];

  /** Any three.js geometry, painted. */
  add(geometry: THREE.BufferGeometry, paint: Paint, matrix?: THREE.Matrix4) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, id = paintIndex(paint);
    for (let i = 0; i < p.count; i++) {
      this.position.push(p.getX(i), p.getY(i), p.getZ(i));
      this.normal.push(n.getX(i), n.getY(i), n.getZ(i));
      this.paint.push(id);
    }
    g.dispose();
    geometry.dispose();
    return this;
  }
  private place({ at, turn = 0 }: { at: V3; turn?: number }) {
    return new THREE.Matrix4().makeRotationAxis(up, (turn * Math.PI) / 180).setPosition(...at);
  }

  box({ size: [w, h, d], ...o }: Placed & { size: V3 }) {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), o.paint, this.place(o));
  }
  /** A flat outline (x, y) given thickness towards the back. Holes are allowed. */
  slab({ shape, depth, curve = 24, ...o }: Placed & { shape: THREE.Shape | [number, number][]; depth: number; curve?: number }) {
    const s = Array.isArray(shape) ? new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y))) : shape;
    return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: curve }).translate(0, 0, -depth), o.paint, this.place(o));
  }
  /**
   * A wall with niches cut into its front: letters, doors, slits. Outlines are measured from the
   * wall's bottom left corner. Everything is sunk to the same depth, so every edge throws the same shadow.
   * at is the middle of the wall's foot, on its front face; the wall goes back from there.
   */
  wall({ size: [w, h, d], cut, niches, curve = 16, ...o }: Placed & { size: V3; cut: number; curve?: number; niches: { shapes: THREE.Shape[]; paint: Paint }[] }) {
    const skin = new THREE.Shape([[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y))), islands: THREE.Shape[] = [];
    const place = this.place(o).multiply(new THREE.Matrix4().makeTranslation(-w / 2, 0, 0));
    for (const { shapes, paint } of niches) for (const s of shapes) {
      const outline = s.getPoints(curve), box = new THREE.Box2().setFromPoints(outline).expandByScalar(0.05);
      skin.holes.push(new THREE.Path(outline));
      for (const hole of s.holes) islands.push(new THREE.Shape(hole.getPoints(curve)));
      this.add(new THREE.PlaneGeometry(box.max.x - box.min.x, box.max.y - box.min.y).translate((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, 0.01 - cut), paint, place);
    }
    this.add(new THREE.ExtrudeGeometry([skin, ...islands], { depth: cut, bevelEnabled: false, curveSegments: curve }).translate(0, 0, -cut), o.paint, place);
    return this.add(new THREE.BoxGeometry(w, h, d - cut).translate(w / 2, h / 2, -cut - (d - cut) / 2), o.paint, place);
  }
  /** A right-angled wedge that climbs from its left end to its right end. Turn it to face other ways. */
  wedge({ size: [w, h, d], ...o }: Placed & { size: V3 }) {
    return this.profile([[-w / 2, 0], [w / 2, 0], [w / 2, h]], d, o);
  }
  /** Steps climbing from left to right. */
  stairs({ size: [w, h, d], steps, ...o }: Placed & { size: V3; steps: number }) {
    const p: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h]];
    for (let i = steps - 1; i >= 0; i--) p.push([-w / 2 + (w * i) / steps, (h * (i + 1)) / steps], [-w / 2 + (w * i) / steps, (h * i) / steps]);
    return this.profile(p, d, o);
  }
  /** A side view given depth, half of it on each side of `at`, so it turns on the spot. */
  private profile(line: [number, number][], d: number, o: Placed) {
    const s = new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y)));
    return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), o.paint, this.place(o));
  }
  /** A round tower. top smaller than bottom makes a cone. */
  drum({ radius, top = radius, height, sides = 64, ...o }: Placed & { radius: number; top?: number; height: number; sides?: number }) {
    return this.add(new THREE.CylinderGeometry(top, radius, height, sides).translate(0, height / 2, 0), o.paint, this.place(o));
  }
  dome({ radius, ...o }: Placed & { radius: number }) {
    return this.add(new THREE.SphereGeometry(radius, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), o.paint, this.place(o));
  }
  /**
   * Part of a ring standing upright, like a stone protractor. Angles in degrees, 0 is right, 90 is up.
   * at is the middle of the circle.
   */
  arc({ inner, outer, from, to, depth, segments = 96, ...o }: Placed & { inner: number; outer: number; from: number; to: number; depth: number; segments?: number }) {
    const s = new THREE.Shape(), a = (from * Math.PI) / 180, b = (to * Math.PI) / 180, n = segments;
    for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n; const [x, y] = [Math.cos(t) * outer, Math.sin(t) * outer]; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const t = a + ((b - a) * i) / n; s.lineTo(Math.cos(t) * inner, Math.sin(t) * inner); }
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
    // Round normals on the curved faces, so the tones change along the curve in clean steps.
    const p = g.attributes.position, m = g.attributes.normal, mid = (inner + outer) / 2;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(m.getZ(i)) > 0.5) continue;
      const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), sign = r > mid ? 1 : -1, nx = m.getX(i), ny = m.getY(i);
      if (Math.abs((nx * x + ny * y) / r) > 0.7) m.setXYZ(i, (sign * x) / r, (sign * y) / r, 0);
    }
    return this.add(g, o.paint, this.place(o));
  }
  /** An arched doorway painted on a wall. at is the middle of its foot, on the wall's surface. */
  door({ size: [w, h], paint = "door", facing = "front", ...o }: { at: V3; size: [number, number]; paint?: Paint; facing?: "front" | "right" | "left"; turn?: number }) {
    const s = new THREE.Shape(), r = w / 2;
    s.moveTo(-r, 0).lineTo(r, 0).lineTo(r, h - r).absarc(0, h - r, r, 0, Math.PI, false).lineTo(-r, 0);
    const g = new THREE.ShapeGeometry(s, 16).translate(0, 0, 0.02);
    const turn = (o.turn ?? 0) + (facing === "right" ? 90 : facing === "left" ? -90 : 0);
    return this.add(g, paint, this.place({ at: o.at, turn }));
  }
  /** A stone channel the marble rolls in, following a line of points (the marble's middle). */
  channel({ points, radius, wall = 0.35, paint }: { points: V3[]; radius: number; wall?: number; paint: Paint }) {
    const r = radius + 0.06, w = r + wall;
    const profile: [number, number][] = [[-w, -w], [w, -w], [w, 0], [r, 0]];
    for (let i = 1; i < 8; i++) { const a = -(Math.PI * i) / 8; profile.push([Math.cos(a) * r, Math.sin(a) * r]); }
    profile.push([-r, 0], [-w, 0]);
    const at = points.map((p) => new THREE.Vector3(...p));
    const rings = at.map((p, i) => {
      const along = new THREE.Vector3().subVectors(at[Math.min(i + 1, at.length - 1)], at[Math.max(i - 1, 0)]).normalize();
      const side = new THREE.Vector3().crossVectors(along, up).normalize(), top = new THREE.Vector3().crossVectors(side, along).normalize();
      return profile.map(([x, y]) => new THREE.Vector3().copy(p).addScaledVector(side, x).addScaledVector(top, y));
    });
    const v: number[] = [], n = profile.length;
    const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => v.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
      const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
      tri(a, d, c); tri(a, c, b);
    }
    const flat = THREE.ShapeUtils.triangulateShape(profile.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const [a, b, c] of flat) { tri(rings[0][a], rings[0][b], rings[0][c]); const e = rings[rings.length - 1]; tri(e[a], e[c], e[b]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return this.add(g, paint);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("paint", new THREE.Float32BufferAttribute(this.paint, 1));
    g.computeBoundingSphere();
    return g;
  }
}
