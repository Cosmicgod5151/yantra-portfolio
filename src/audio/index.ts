// Sound on the page. It never starts by itself: only start() turns it on, and only a press calls it.
import type { NoteEvent } from "@/engine/contract";
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";
import { Conductor, blind, type Eyes } from "./conductor";
import type { Bank, Sound } from "./engine";

const KEY = "yantra-sound";
type Touch = Omit<NoteEvent, "at"> & { pan?: number };
export const soundOn = signal(false);
/** Set by the 3D, so sounds come from where things are. */
export const eyes: { now: Eyes } = { now: blind };

let ctx: AudioContext | null = null, sound: Sound | null = null, making: Promise<Sound> | null = null, conductor: Conductor | null = null, night: unknown = null;

export const remembered = (): "on" | "off" | null => { try { return localStorage.getItem(KEY) as "on" | "off" | null; } catch { return null; } };
const remember = (v: "on" | "off") => { try { localStorage.setItem(KEY, v); } catch { /* private window */ } };

let bank: Promise<Bank> | null = null;
/** Fetches the sounds ahead of time, silently, so the first note is there when the star lands. Skipped on saved data. */
export function warm() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  bank ??= import("./engine").then(({ loadBank }) => loadBank(new OfflineAudioContext(2, 1, 48000)));
  bank.catch(() => { bank = null; });
}

/** A letter pressed while the instrument was still on its way: it plays as soon as it can. */
let first: Touch | null = null;
/** True while the first sound is still on its way: the notes are loading, or the speaker's clock hasn't started. */
export const coming = () => soundOn.value && !(sound && ctx && ctx.currentTime > 0);

/** Turns sound on. Must run inside a press, or browsers refuse. */
export async function start() {
  soundOn.set(true);
  remember("on");
  ctx ??= new AudioContext({ latencyHint: "interactive" });
  void ctx.resume();
  making ??= import("./engine").then(async ({ Sound }) => Sound.make(ctx!, bank ? await bank.catch(() => undefined) : undefined));
  try { sound = await making; } catch (e) { making = null; soundOn.set(false); console.warn("Sound could not start.", e); return; }
  if (soundOn.value) {
    sound.fade(1, 0.06);
    if (first) sound.play({ ...first, time: world.place?.time ?? 0 });
  }
  first = null;
}
export function stop() {
  soundOn.set(false);
  night = null; // a fresh start next time, so nothing passed in silence is played late
  remember("off");
  sound?.fade(0, 0.25);
  setTimeout(() => { if (!soundOn.value) void ctx?.suspend(); }, 500);
}
export const toggle = () => (soundOn.value ? stop() : void start());
/** For "Drop the marble" and "Let it run": turns sound on unless the visitor has muted the site before. */
export const startUnlessMuted = () => { if (!soundOn.value && remembered() !== "off") void start(); };

/**
 * Something was touched by hand: a letter, a dial, a door. Silent while sound is off.
 * ask is for buttons that say "Play": pressing one asks for sound, unless the visitor has muted the site.
 */
export function touch(note: Touch, ask = false) {
  if (ask) startUnlessMuted();
  if (!soundOn.value) return;
  if (sound) sound.play({ ...note, time: world.place?.time ?? 0 });
  else if (ask) first = note;
}
/** A plain sound from the bank: "gate", "thud", "tick", "latch", "drop", "splash", "knock", "step". */
export function clip(name: string, gain = 0.4, rate = 1, pan = 0) {
  if (sound && soundOn.value) sound.clip(name, sound.ctx.currentTime, gain, rate, pan);
}
/** The music stops for a moment: a refusal. */
export function hush(seconds = 2) { if (sound && soundOn.value) sound.hush(seconds); }

/** Once per frame. */
export function tick(dt: number) {
  if (!sound || !ctx || !soundOn.value || !world.night) return;
  // A sleeping clock would save every note up and play them all at once on waking.
  if (ctx.state !== "running") { night = null; return; }
  if (night !== world.night) { night = world.night; conductor = new Conductor(world.night); }
  conductor!.tick(sound, eyes.now, world.progress, dt, ctx.currentTime);
}

if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  if (!ctx || !soundOn.value) return;
  if (document.hidden) { sound?.fade(0, 0.2); setTimeout(() => { if (document.hidden) void ctx?.suspend(); }, 300); }
  else void ctx.resume().then(() => { if (soundOn.value) sound?.fade(1, 0.6); });
});
