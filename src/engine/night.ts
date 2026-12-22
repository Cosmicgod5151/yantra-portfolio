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
  time: [number, number];
  /** Where the station's own zero point stands in the world. */
  at: V3;
  path: V3[];
  pace: number[];
  notes: NoteEvent[];
  camera: CameraKey[];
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
  constructor(stations: Station[], readonly layout: Layout) {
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
        pace: own.pace ?? evenPace(path), notes: own.notes, camera: own.camera,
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
    return { segment, u, time: lerp(segment.time[0], segment.time[1], u) };
  }

  /** Progress for a point inside a station. */
  progress(slug: string, u = 0) {
    const s = this.segments.find((x) => x.station.slug === slug);
    return s ? lerp(s.start, s.end, u) : 0;
  }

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
    const end = i === stations.length - 1 ? 1 : start + (s.time[1] - s.time[0]) / all;
    const one = { slug: s.slug, title: s.title, start, end, posterAt: s.posterAt, time: [s.time[0], stations[i + 1]?.time[0] ?? s.time[1]] as [number, number] };
    start = end;
    return one;
  });
}
