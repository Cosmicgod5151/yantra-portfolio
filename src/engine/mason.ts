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
  /** A flat outline (x, y) given thickness towards the back, or to both sides with middle. Holes are allowed. */
  slab({ shape, depth, curve = 24, middle = false, ...o }: Placed & { shape: THREE.Shape | [number, number][]; depth: number; curve?: number; middle?: boolean }) {
    const s = Array.isArray(shape) ? new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y))) : shape;
    return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: curve }).translate(0, 0, middle ? -depth / 2 : -depth), o.paint, this.place(o));
  }
  /** A right-angled wedge that climbs from its left end to its right end. Turn it to face other ways. */
  wedge({ size: [w, h, d], ...o }: Placed & { size: V3 }) {
    return this.slab({ ...o, at: [o.at[0], o.at[1], o.at[2] + d / 2], shape: [[-w / 2, 0], [w / 2, 0], [w / 2, h]], depth: d });
  }
  /** Steps climbing from left to right. */
  stairs({ size: [w, h, d], steps, ...o }: Placed & { size: V3; steps: number }) {
    const p: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h]];
    for (let i = steps - 1; i >= 0; i--) p.push([-w / 2 + (w * i) / steps, (h * (i + 1)) / steps], [-w / 2 + (w * i) / steps, (h * i) / steps]);
    return this.slab({ ...o, at: [o.at[0], o.at[1], o.at[2] + d / 2], shape: p, depth: d });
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

  /**
   * A row of arches that carries the marble's channel over open ground, like an old aqueduct.
   * points is the line of the marble's middle; ground is the floor it stands on.
   */
  aqueduct({ points, radius, ground, paint, channel = paint, span = 7, pier = 1.5, thick = 2.2, doors = false }: { points: V3[]; radius: number; ground: number; paint: Paint; channel?: Paint; span?: number; pier?: number; thick?: number; doors?: boolean }) {
    this.channel({ points, radius, paint: channel });
    // Walk along the line and put a pier every span, measured on the ground.
    const flat = [0];
    for (let i = 1; i < points.length; i++) flat.push(flat[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][2] - points[i - 1][2]));
    const all = flat[flat.length - 1], n = Math.max(1, Math.round(all / span));
    const at = (d: number): V3 => {
      let i = 0;
      while (i < flat.length - 2 && flat[i + 1] < d) i++;
      const t = (d - flat[i]) / (flat[i + 1] - flat[i] || 1), a = points[i], b = points[i + 1];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    };
    const under = radius + 0.41; // the channel's own underside
    for (let i = 0; i < n; i++) {
      const a = at((all * i) / n), b = at((all * (i + 1)) / n), L = Math.hypot(b[0] - a[0], b[2] - a[2]), ha = a[1] - under - ground, hb = b[1] - under - ground;
      if (Math.max(ha, hb) < 0.3) continue;
      const turn = (-Math.atan2(b[2] - a[2], b[0] - a[0]) * 180) / Math.PI, r = (L - pier) / 2, low = Math.min(ha, hb), s = new THREE.Shape();
      s.moveTo(0, 0);
      const spring = low - r - 0.7;
      if (spring > 0.4) {
        s.lineTo(pier / 2, 0).lineTo(pier / 2, spring).absarc(L / 2, spring, r, Math.PI, 0, true).lineTo(L - pier / 2, 0);
        // A tall bridge gets a lower row of arches to steady it.
        for (let y = spring - r * 2.6; y > r * 1.4; y -= r * 2.6) {
          const bar = new THREE.Shape();
          bar.moveTo(pier / 2, y).absarc(L / 2, y, r, Math.PI, 0, true).lineTo(L - pier / 2, y + r + 0.8).lineTo(pier / 2, y + r + 0.8);
          this.slab({ at: [a[0], ground, a[2]], shape: bar, depth: thick * 0.8, paint, turn, curve: 20, middle: true });
        }
      }
      s.lineTo(L, 0).lineTo(L, hb).lineTo(0, ha).lineTo(0, 0);
      this.slab({ at: [a[0], ground, a[2]], shape: s, depth: thick, paint, turn, curve: 20, middle: true });
      if (doors && spring <= 0.4 && low > 2.6) this.door({ at: [(a[0] + b[0]) / 2, ground, (a[2] + b[2]) / 2 + thick / 2], size: [0.9, 1.7] });
    }
    return this;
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
