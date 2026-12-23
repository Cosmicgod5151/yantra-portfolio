// One night, made of stations placed end to end. Turns the one number (progress, 0 to 1)
// into: which station, how far along it, what time of night, and where the station stands.
import type { CameraKey, Layout, NoteEvent, Station, V3 } from "./contract.ts";
import { add3, clamp, find, lerp, lerp3, sub3 } from "./math.ts";

export interface Segment {
  station: Station;
  index: number;
  /** Progress where it starts and ends. */
  start: number;
  end: number;
  /** Time of night where it starts and ends. Stations that aren't built are skipped without a jump. */
  /** From its own beginning to the beginning of the next one, and its own end. */
  time: [number, number];
  own: number;
  /** Where the station's own zero point stands in the world. */
  at: V3;
  path: V3[];
  pace: number[];
  notes: NoteEvent[];
  rolls: [number, number][];
  star: [number, number] | null;
  /** How long it takes when the night runs by itself. */
  seconds: number;
  camera: CameraKey[];
}

/**
 * The time of night along a station. It keeps its own hours until the marble is on its way out, and only then
 * hurries on to where the next station begins. With every station built, that is one even line.
 */
export function hourAt({ time: [from, next], own }: { time: [number, number]; own: number }, u: number) {
  const LEAVING = 0.9, then = lerp(from, own, LEAVING);
  return u < LEAVING ? lerp(from, own, u) : lerp(then, next, (u - LEAVING) / (1 - LEAVING));
}

export interface Place { segment: Segment; u: number; time: number }

/** The gap the marble rolls across between two stations, so neighbours never touch. */
export const JOIN: V3 = [0, 0, 0];

function evenPace(path: V3[]) {
  const pace = [0];
  for (let i = 1; i < path.length; i++) pace.push(pace[i - 1] + Math.hypot(...sub3(path[i], path[i - 1])));
  const all = pace[pace.length - 1] || 1;
  return pace.map((p) => p / all);
}

export class Night {
  readonly segments: Segment[] = [];
  readonly layout: Layout;
  constructor(stations: Station[], layout: Layout) {
    this.layout = layout;
    const length = (s: Station) => s.time[1] - s.time[0];
    const all = stations.reduce((sum, s) => sum + length(s), 0) || 1;
    let start = 0, inlet: V3 = [0, 0, 0];
    stations.forEach((station, index) => {
      const own = layout === "tall" ? { ...station, ...station.tall } : station;
      const path = own.path, end = index === stations.length - 1 ? 1 : start + length(station) / all;
      const at = sub3(inlet, path[0]);
      this.segments.push({
        station, index, start, end, at, path,
        time: [station.time[0], stations[index + 1]?.time[0] ?? station.time[1]],
        own: station.time[1],
        pace: own.pace ?? evenPace(path), notes: own.notes, rolls: own.rolls ?? [], star: own.star ?? null, camera: own.camera,
        seconds: own.seconds ?? length(station) * 180,
      });
      inlet = add3(add3(at, path[path.length - 1]), JOIN);
      start = end;
    });
  }

  locate(progress: number): Place {
    const p = clamp(progress);
    let i = 0;
    while (i < this.segments.length - 1 && p >= this.segments[i].end) i++;
    const segment = this.segments[i];
    const u = clamp((p - segment.start) / (segment.end - segment.start || 1));
    return { segment, u, time: hourAt(segment, u) };
  }

  /** Progress for a point inside a station. */
  progress(slug: string, u = 0) {
    const s = this.segments.find((x) => x.station.slug === slug);
    return s ? lerp(s.start, s.end, u) : 0;
  }

  /** Which way up the marble is, as a quaternion. Carries on from station to station. */
  turn(segment: Segment, u: number, radius: number): [number, number, number, number] {
    const { path, pace, index } = segment;
    if (!this.turns[index]) {
      const before = index ? this.turn(this.segments[index - 1], 1, radius) : undefined;
      this.turns[index] = rolled(path, radius, before, (i) => segment.rolls.some(([a, b]) => pace[i] > a + 1e-9 && pace[i] <= b + 1e-9));
    }
    const q = this.turns[index], i = Math.min(find(pace, u), path.length - 2), t = clamp((u - pace[i]) / (pace[i + 1] - pace[i] || 1e-9));
    const a = q.subarray(i * 4, i * 4 + 4), b = q.subarray(i * 4 + 4, i * 4 + 8), side = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
    const out = [0, 1, 2, 3].map((k) => a[k] + (b[k] * side - a[k]) * t), n = Math.hypot(...out) || 1;
    return [out[0] / n, out[1] / n, out[2] / n, out[3] / n];
  }
  private turns: Float32Array[] = [];

  /** Where the marble is, in the world. */
  marble(segment: Segment, u: number): V3 {
    return add3(segment.at, along(segment.path, segment.pace, u));
  }
}

/** A point on a path at u (0 to 1), following its pace. */
export function along(path: V3[], pace: number[], u: number): V3 {
  const i = Math.min(find(pace, u), path.length - 2);
  if (path.length < 2) return path[0];
  return lerp3(path[i], path[i + 1], clamp((u - pace[i]) / (pace[i + 1] - pace[i] || 1e-9)));
}

/** Start and end progress of each station, without the geometry: enough for the page and the scale. */
export function spans(stations: Pick<Station, "slug" | "title" | "time" | "posterAt">[]) {
  const all = stations.reduce((sum, s) => sum + s.time[1] - s.time[0], 0) || 1;
  let start = 0;
  return stations.map((s, i) => {
    const end = i === stations.length - 1 ? 1 : start + (s.time[1] - s.time[0]) / all, one = { slug: s.slug, title: s.title, start, end, posterAt: s.posterAt, time: [s.time[0], stations[i + 1]?.time[0] ?? s.time[1]] as [number, number], own: s.time[1] };
    start = end;
    return one;
  });
}

/**
 * Which way up the marble is at every point of a path, as quaternions (x, y, z, w).
 * Worked out once from the path itself, so it rolls without slipping forwards and backwards.
 * On stone every bit of the way turns it, even straight up; in the air only the way along the ground does.
 */
export function rolled(path: V3[], radius: number, first: [number, number, number, number] = [0, 0, 0, 1], onStone = (_: number) => false) {
  const out = new Float32Array(path.length * 4);
  let q = first, ax = 0, az = -1;
  out.set(q);
  for (let i = 1; i < path.length; i++) {
    const d = sub3(path[i], path[i - 1]), flat = Math.hypot(d[0], d[2]), far = Math.hypot(...d);
    if (far > 1e-9) {
      // Turns around the line on the ground square to where it is going, and keeps that line while it climbs.
      if (flat > far * 0.02) { ax = d[2] / flat; az = -d[0] / flat; }
      const half = (onStone(i) ? far : flat) / radius / 2, s = Math.sin(half), w = Math.cos(half);
      const [x, y, z, k] = q, bx = ax * s, bz = az * s;
      q = [w * x + bx * k - bz * y, w * y + bz * x - bx * z, w * z + bz * k + bx * y, w * k - bx * x - bz * z];
      const n = Math.hypot(...q);
      q = [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
    }
    out.set(q, i * 4);
  }
  return out;
}
