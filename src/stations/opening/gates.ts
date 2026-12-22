// The eight letters, drawn as openings in a wall. Not a font: every stroke keeps its width while the
// height changes, so a letter can be three times as tall as another and still belong to the same name.
//
// A real wall can't hold a loose stone in the air, so the closed letters (A, R, D) keep one thin strip
// of wall, the way a stencil does. Each function returns outlines that never touch each other.
import * as THREE from "three";

export interface Gate {
  /** Width, height, upright stroke, level stroke and the thin strip that holds a counter. */
  w: number; h: number; s: number; b: number; g: number;
}
type P = [number, number];

const outline = (points: P[]) => new THREE.Path(points.map(([x, y]) => new THREE.Vector2(x, y)));

/** Points along part of an ellipse, in degrees. */
function bow(cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 20): P[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

/** A line given thickness: s where it runs upright, b where it runs level. */
function ribbon(line: P[], s: number, b: number): P[] {
  const one: P[] = [], two: P[] = [];
  line.forEach(([x, y], i) => {
    const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, half = Math.hypot(nx * s, ny * b) / 2;
    one.push([x + nx * half, y + ny * half]);
    two.push([x - nx * half, y - ny * half]);
  });
  return [...one, ...two.reverse()];
}

const DRAW: Record<string, (o: Gate) => P[][]> = {
  A({ w, h, s, b, g }) {
    const top = Math.min(w * 0.52, s * 1.75), foot = s * 1.04, a = (w - top) / 2, mid = w / 2;
    // The inner edges run from the feet to the strip that holds the counter.
    const y1 = h * 0.2 + 0.35, y2 = y1 + b, inner = (y: number) => foot + ((mid - g / 2 - foot) * y) / h;
    return [[
      [0, 0], [a, h], [mid - g / 2, h], [inner(y2), y2], [w - inner(y2), y2], [mid + g / 2, h], [w - a, h], [w, 0],
      [w - foot, 0], [w - inner(y1), y1], [inner(y1), y1], [foot, 0],
    ]];
  },
  S({ w, h, s, b }) {
    // One ribbon: over the top, down the left, across, down the right and round the bottom.
    const r = w / 2, rx = r - s / 2, ry = r - b / 2, end = Math.max(0.5, h * 0.06), k = Math.max(s * 0.72, h * 0.115), m = h / 2;
    const line: P[] = [[w - s / 2, h - r - end], ...bow(r, h - r, rx, ry, 0, 180)];
    for (let i = 1, n = 26; i <= n; i++) {
      const t = i / n, u = 1 - t, c = k * 2 * 0.62, y1 = m + k, y2 = m - k;
      line.push([(u ** 3 + 3 * u * u * t) * (s / 2) + (3 * u * t * t + t ** 3) * (w - s / 2), u ** 3 * y1 + 3 * u * u * t * (y1 - c) + 3 * u * t * t * (y2 + c) + t ** 3 * y2]);
    }
    line.push(...bow(r, r, rx, ry, 0, -180), [s / 2, r + end]);
    return [ribbon(line, s, b)];
  },
  H({ w, h, s, b }) {
    const y1 = h * 0.5 - b / 2, y2 = y1 + b;
    return [[[0, 0], [0, h], [s, h], [s, y2], [w - s, y2], [w - s, h], [w, h], [w, 0], [w - s, 0], [w - s, y1], [s, y1], [s, 0]]];
  },
  I({ w, h }) { return [[[0, 0], [0, h], [w, h], [w, 0]]]; },
  R({ w, h, s, b, g }) {
    // The bowl is a half circle at the right; the leg leaves from its underside.
    const bowl = h * 0.53, y0 = h - bowl, r = Math.min(bowl / 2, w - s - g - 0.4), cx = w - r - 0.12, ri = r - s, rb = r - b;
    const top = h - r, low = y0 + r, legTop = w - s * 1.5, legW = s * 1.06;
    return [[
      [0, 0], [0, h], [s, h], [s, y0 + b], [cx, y0 + b], ...bow(cx, low, ri, rb, -90, 0), ...bow(cx, top, ri, rb, 0, 90), [s + g, h - b], [s + g, h],
      ...bow(cx, top, r, r, 90, 0), ...bow(cx, low, r, r, 0, -62), [w, 0], [w - legW, 0], [legTop - legW * 0.42, y0], [s, y0], [s, 0],
    ]];
  },
  W({ w, h, s, b }) {
    // Four leaning strokes. The middle peak stops short, so the two halves stay easy to tell apart.
    const f = s * 0.98, q = w * 0.268, peak = h * 0.86, mid = w / 2, half = f * 0.52;
    return [[
      [0, h], [f, h], [q + f * 0.06, b * 1.5], [mid - half, peak], [mid + half, peak], [w - q - f * 0.06, b * 1.5], [w - f, h], [w, h],
      [w - q + f * 0.52, 0], [w - q - f * 0.58, 0], [mid, peak - b * 1.75], [q + f * 0.58, 0], [q - f * 0.52, 0],
    ]];
  },
  D({ w, h, s, b, g }) {
    const r = Math.min(h / 2, w - s - g), cx = w - r, ri = r - s, rb = r - b;
    return [[
      [0, 0], [0, h], [s, h], [s, b], [cx, b], ...bow(cx, r, ri, rb, -90, 0), ...bow(cx, h - r, ri, rb, 0, 90), [s + g, h - b], [s + g, h],
      ...bow(cx, h - r, r, r, 90, 0), ...bow(cx, r, r, r, 0, -90),
    ]];
  },
};

/** The openings of a letter, with its lower left corner at x, y. */
export function gate(letter: string, o: Gate, x = 0, y = 0): THREE.Path[] {
  return DRAW[letter](o).map((points) => outline(points.map(([a, b]) => [a + x, b + y])));
}
