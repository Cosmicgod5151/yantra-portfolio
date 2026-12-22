// Records any stretch of the night without speakers, faster than real time. For measuring only.
import { world } from "@/engine/world";
import { runAt, runLength } from "@/engine/run";
import { Conductor } from "./conductor";
import { Sound } from "./engine";
import { eyes } from "./index";

/** Plays the night the way "Let it run" does, from one second to another, and returns a WAV file. */
export async function record({ from = 0, to = Infinity, rate = 48000, script }: { from?: number; to?: number; rate?: number; script?: (seconds: number) => number } = {}) {
  const night = world.night!, end = Math.min(to, runLength(night)), seconds = end - from, tail = 2.5;
  const ctx = new OfflineAudioContext(2, Math.ceil((seconds + tail) * rate), rate), sound = await Sound.make(ctx), conductor = new Conductor(night), step = 1 / 40;
  sound.fade(1, 0.05, 0);
  const tick = (t: number, dt: number) => conductor.tick(sound, eyes.now, script ? script(Math.min(t, seconds)) : runAt(night, from + Math.min(t, seconds)), dt, t);
  tick(0, 0);
  for (let k = 1; k * step < seconds + tail; k++) void ctx.suspend(k * step).then(() => { tick(k * step, step); void ctx.resume(); });
  return wav(await ctx.startRendering());
}

function wav(b: AudioBuffer) {
  const n = b.length, out = new DataView(new ArrayBuffer(44 + n * 8)), text = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  text(0, "RIFF"); out.setUint32(4, 36 + n * 8, true); text(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 3, true); out.setUint16(22, 2, true);
  out.setUint32(24, b.sampleRate, true); out.setUint32(28, b.sampleRate * 8, true); out.setUint16(32, 8, true); out.setUint16(34, 32, true); text(36, "data"); out.setUint32(40, n * 8, true);
  const l = b.getChannelData(0), r = b.getChannelData(1);
  for (let i = 0; i < n; i++) { out.setFloat32(44 + i * 8, l[i], true); out.setFloat32(48 + i * 8, r[i], true); }
  return out.buffer;
}
