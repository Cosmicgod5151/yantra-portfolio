// A twin-engined airliner, drawn by us from scratch. No photograph and no real aircraft was used.
// Its own measures: a runs from the tail to the nose, b is up, c goes out along the right wing (the near one).
// Every part is a sheet: a function from two numbers between 0 and 1 to a point.

const DEG = Math.PI / 180, { sin, cos, sqrt, abs, max, min, PI, tan } = Math;
const mix = (x, y, t) => x + (y - x) * t;

/** Half the length, and the radius of the body. */
export const HALF = 20;
const R = 2.45;

/** The body: its radius and the height of its middle line at a. */
function body(a) {
  if (a > 13.6) { const t = (a - 13.6) / 6.4; return [R * (1 - t ** 2.15) ** 0.56, -0.62 * t ** 2]; }
  if (a < -7) { const t = (-7 - a) / 13; return [R * (1 - 0.93 * t ** 1.55), 1.5 * t ** 1.5]; }
  return [R, 0];
}
/** Half the thickness of a wing at t (0 front edge, 1 back edge), for a chord of 1. */
const foil = (t) => 0.62 * (0.2969 * sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1015 * t ** 4);

/** The wing at c: front edge, back edge and height. */
const TIP = 19.6, KINK = 7.2, ROOT = 1.6;
function wing(c) {
  const front = 7.4 - (c - ROOT) * tan(28.5 * DEG), back = c < KINK ? mix(-3.4, -3.7, (c - ROOT) / (KINK - ROOT)) : mix(-3.7, -5.1, (c - KINK) / (TIP - KINK));
  return [front, back, -1.05 + (c - ROOT) * tan(5.4 * DEG)];
}
const ENGINE = { c: 6.9, front: 8.7, back: 2.9, r: 1.6 };

/** All the parts. side is -1 and 1 for things there are two of. kind says how it is painted. */
export function parts() {
  const list = [];
  const add = (name, kind, at, size) => list.push({ name, kind, at, size });
  add("body", "body", (u, v) => { const a = mix(-HALF, HALF, u), [r, h] = body(a), w = 2 * PI * v; return [a, h + r * cos(w), r * sin(w)]; }, [40, 14.5]);
  for (const side of [-1, 1]) {
    const s = side < 0 ? "far " : "near ", k = (p) => [p[0], p[1], p[2] * side];
    for (const top of [1, -1]) {
      add(s + "wing", top > 0 ? "wing" : "under", (u, t) => { const c = mix(ROOT, TIP, u), [f, b, h] = wing(c), long = f - b; return k([f - t * long, h + top * foil(t) * long, c]); }, [18.2, 8]);
      add(s + "tailplane", "tail", (u, t) => { const c = mix(0.5, 7.5, u), f = -13.9 - (c - 0.5) * tan(33 * DEG), long = mix(4.3, 1.8, u); return k([f - t * long, 1.25 + (c - 0.5) * tan(7 * DEG) + top * foil(t) * long, c]); }, [7.2, 4]);
    }
    // The bent-up tip of the wing.
    add(s + "tip", "tip", (u, t) => { const [f, b, h] = wing(TIP), long = mix(f - b, 0.75, u); return k([f - 1.9 * u - t * long, h + 2.5 * u ** 1.25, TIP + 0.75 * u ** 0.7]); }, [2.7, 2]);
    // An engine: the hood, its lip, and the round spinner inside.
    const { c, front, back, r } = ENGINE, h = wing(c)[2] - 1.5;
    add(s + "engine", "engine", (u, v) => { const a = mix(front, back, u), q = r * (0.93 + 0.32 * u - 0.55 * u * u), w = 2 * PI * v; return k([a, h + q * cos(w), c + q * sin(w)]); }, [5.6, 8.9]);
    add(s + "lip", "lip", (u, v) => { const q = r * mix(0.76, 0.94, u), w = 2 * PI * v; return k([front + 0.05, h + q * cos(w), c + q * sin(w)]); }, [0.3, 8]);
    add(s + "fan", "dark", (u, v) => { const q = r * 0.76 * u, w = 2 * PI * v; return k([front - 0.15, h + q * cos(w), c + q * sin(w)]); }, [1, 6]);
    add(s + "pylon", "engine", (u, v) => k([mix(front - 1.6, back + 0.6, u), mix(h + r * 0.8, wing(c)[2] + 0.1, v), c]), [4, 1.4]);
  }
  add("fin", "fin", (u, t) => { const f = -9.9 - 7.4 * u - 1.9 * (1 - u) ** 6 * -1, b = mix(-18.4, -20.2, u); return [mix(f, b, t), 2.05 + 7 * u - 0.1 * t, 0]; }, [7.3, 6]);
  return list;
}

/** Turns the aircraft: bank lowers the near wing, climb lifts the nose, turn brings the nose towards us. Degrees. */
export function pose({ bank, climb, turn, scale = 1, at }) {
  const [B, C, T] = [bank * DEG, climb * DEG, turn * DEG];
  return ([a, b, c]) => {
    const b1 = b * cos(B) - c * sin(B), z1 = c * cos(B) + b * sin(B);
    const x2 = a * cos(C) - b1 * sin(C), y2 = a * sin(C) + b1 * cos(C);
    return [at[0] + scale * (x2 * cos(T) - z1 * sin(T)), at[1] + scale * y2, at[2] + scale * (x2 * sin(T) + z1 * cos(T))];
  };
}

/**
 * The paint: which of the five colours of grain belongs here, how densely they lie, and where nothing lies at all.
 * The colours are those of the papers' topics (see palette.ts): 0 cream, 1 pale blue, 2 pink, 3 gold, 4 mint.
 */
export function paint(kind, [a, b, c], up, u, v) {
  if (kind === "dark" || kind === "under") return null;
  if (kind === "body") {
    const w = min(v, 1 - v) * 360;
    // The windscreen, the row of windows and the doors are bare: the night shows through.
    const pane = (w - 3) / 21, k = Math.floor(pane), q = pane - k, low = 17.75 - 0.42 * pane, high = low - 1.32 + 0.12 * pane;
    if (pane > 0 && k < 3 && a > high - 0.16 && a < low + 0.16) { if (q > 0.09 && q < 0.91 && a > high && a < low) return null; return { family: up > 0.5 ? 0 : 1, dense: 1.5 }; }
    if (w > 61 && w < 68 && a > -12.5 && a < 14) return null;
    for (const d of [12.9, -11.6]) if (w > 50 && w < 102 && abs(abs(a - d) - 0.66) < 0.1) return null;
    if (w > 84 && w < 101) return { family: 2, dense: 1 };
    return up > 0.5 ? { family: 0, dense: 1 } : { family: 1, dense: up > -0.25 ? 0.8 : 0.58 };
  }
  if (kind === "wing") {
    // The line where the flaps begin.
    if (abs(v - 0.74) < 0.018 && u > 0.04 && u < 0.72) return null;
    return v < 0.09 ? { family: 3, dense: 1 } : v > 0.74 && u < 0.72 ? { family: 1, dense: 0.92 } : { family: 0, dense: 1 };
  }
  if (kind === "tip") return { family: 2, dense: 1 };
  if (kind === "tail") return v < 0.13 ? { family: 3, dense: 1 } : { family: 0, dense: 0.95 };
  if (kind === "fin") { const band = u * 1.25 - v * 0.28; return band > 0.34 && band < 0.6 ? { family: 3, dense: 1 } : { family: 2, dense: 1 }; }
  if (kind === "lip") return { family: 3, dense: 1 };
  return { family: up > 0.35 ? 4 : 1, dense: up > 0.35 ? 1 : 0.7 };
}
