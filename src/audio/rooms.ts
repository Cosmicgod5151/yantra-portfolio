// Every building has its own echo. The echoes are computed, so there is nothing to download.
import type { Room } from "../engine/contract.ts";
import { randomFrom } from "../engine/math.ts";

interface Shape {
  /** Seconds until the echo has faded away. */
  tail: number;
  /** Seconds before it starts. */
  gap: number;
  /** 0 to 1: how quickly the high part goes. Stone is dull, open air duller. */
  dull: number;
  /** Single clear reflections: [seconds, level]. */
  walls: [number, number][];
  wet: number;
}
export const ROOMS: Record<Room, Shape> = {
  open: { tail: 1.1, gap: 0.03, dull: 0.72, walls: [[0.09, 0.35], [0.21, 0.28], [0.34, 0.12]], wet: 0.2 },
  well: { tail: 3.4, gap: 0.018, dull: 0.62, walls: [[0.028, 0.5], [0.057, 0.42], [0.086, 0.34], [0.116, 0.26], [0.146, 0.2]], wet: 0.4 },
  tower: { tail: 2.1, gap: 0.012, dull: 0.45, walls: [[0.016, 0.45], [0.033, 0.35], [0.071, 0.2]], wet: 0.32 },
  hall: { tail: 2.7, gap: 0.026, dull: 0.52, walls: [[0.041, 0.3], [0.067, 0.24]], wet: 0.34 },
};

export function makeRoom(ctx: BaseAudioContext, room: Room) {
  const { tail, gap, dull, walls } = ROOMS[room], rate = ctx.sampleRate, n = Math.ceil((tail + gap) * rate);
  const buffer = ctx.createBuffer(2, n, rate), from = Math.floor(gap * rate);
  let energy = 0;
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c), random = randomFrom(97 + c * 13 + room.length * 7);
    let low = 0, high = 0;
    for (let i = from; i < n; i++) {
      const t = (i - from) / rate, k = 0.12 + 0.86 * Math.min(1, dull * (0.55 + (0.75 * t) / tail));
      low += (random() * 2 - 1 - low) * (1 - k);
      high += (low - high) * 0.004; // takes the rumble out
      d[i] = (low - high) * Math.exp((-6.9 * t) / tail) * Math.min(1, t / 0.012);
    }
    for (const [at, level] of walls) {
      const i = Math.floor((at + (c ? 0.0017 : 0)) * rate);
      for (let k = 0; k < 40; k++) if (i + k < n) d[i + k] += level * 0.12 * Math.exp(-k / 9);
    }
    for (const v of d) energy += v * v;
  }
  const level = 1 / Math.sqrt(energy / 2);
  for (let c = 0; c < 2; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= level; }
  return buffer;
}
