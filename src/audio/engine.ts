// The instrument. It plays notes, the air and the rooms into any audio context, live or offline,
// so the whole night can be recorded faster than real time and measured.
import type { NoteEvent, Room, Voice } from "../engine/contract.ts";
import bank from "./bank.json" with { type: "json" };
import { ROOMS, makeRoom } from "./rooms.ts";
import { SCALES, midi, stepNote, type ScaleName } from "./scales.ts";

type Clip = { buffer: AudioBuffer; from: number; length: number };
export interface Bank { notes: Record<string, Clip>; crickets: AudioBuffer; birds: AudioBuffer }

/** Level of each voice, and a second quiet layer that gives the note its material. */
const VOICES: Record<Voice, { tuned?: string; gain: number; touch?: string; touchGain?: number; touchRate?: number }> = {
  stone: { tuned: "stone", gain: 0.5, touch: "step", touchGain: 0.09, touchRate: 0.7 },
  brass: { tuned: "brass", gain: 0.42, touch: "latch", touchGain: 0.03, touchRate: 0.8 },
  wood: { tuned: "wood", gain: 0.42, touch: "knock", touchGain: 0.09, touchRate: 1 },
  glass: { tuned: "glass", gain: 0.24 },
  bowl: { tuned: "bowl", gain: 0.3 },
  water: { gain: 0.32, touch: "drop", touchGain: 1 },
  gate: { gain: 0.5, touch: "gate", touchGain: 1 },
  tick: { gain: 0.2, touch: "tick", touchGain: 1 },
};
const TUNED: Record<string, [name: string, midi: number][]> = {};
for (const name of Object.keys(bank.notes)) { const [voice, pitch] = name.split("."); if (pitch) (TUNED[voice] ??= []).push([name, midi(pitch)]); }

const canOpus = () => typeof document === "undefined" || new Audio().canPlayType('audio/webm; codecs="opus"') !== "";

export async function loadBank(ctx: BaseAudioContext): Promise<Bank> {
  const get = async (name: string) => {
    for (const kind of canOpus() ? ["webm", "m4a"] : ["m4a", "webm"]) {
      try { const r = await fetch(`/sound/${name}.${kind}`); if (r.ok) return await ctx.decodeAudioData(await r.arrayBuffer()); } catch { /* try the other kind */ }
    }
    throw new Error(`Could not load the sound ${name}`);
  };
  const [notes, crickets, birds] = await Promise.all([get("notes"), get("crickets"), get("birds")]);
  const d = notes.getChannelData(0), rate = notes.sampleRate, clips: Record<string, Clip> = {};
  for (const [name, [at, length]] of Object.entries(bank.notes as unknown as Record<string, [number, number]>)) {
    // Codecs shift sound by a few milliseconds. Find where this one really starts.
    let i = Math.max(0, Math.floor((at - 0.03) * rate)), top = 0;
    const end = Math.min(d.length, Math.floor((at + 0.25) * rate));
    for (let k = i; k < end; k++) top = Math.max(top, Math.abs(d[k]));
    while (i < end && Math.abs(d[i]) < top * 0.02) i++;
    clips[name] = { buffer: notes, from: Math.max(0, i / rate - 0.002), length: length - 0.02 };
  }
  return { notes: clips, crickets, birds };
}

export class Sound {
  readonly ctx: BaseAudioContext;
  /** Everything goes through here; mute fades it. */
  readonly master: GainNode;
  readonly air: AudioWorkletNode;
  private bank: Bank;
  private dry: GainNode;
  private send: GainNode;
  private rooms = new Map<Room, { input: GainNode; output: GainNode }>();
  private beds: Record<"crickets" | "birds" | "drone", GainNode>;
  private music: GainNode;
  private airGain: GainNode;
  private live = new Set<{ stop: number; gain: GainNode; source: AudioBufferSourceNode }>();
  private room: Room | null = null;

  static async make(ctx: BaseAudioContext, bank?: Bank) {
    await ctx.audioWorklet.addModule("/sound/worklet.js");
    return new Sound(ctx, bank ?? (await loadBank(ctx)));
  }
  private constructor(ctx: BaseAudioContext, bank: Bank) {
    this.ctx = ctx;
    this.bank = bank;
    const gain = (v: number, to?: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const ceiling = new AudioWorkletNode(ctx, "ceiling", { outputChannelCount: [2] });
    ceiling.connect(ctx.destination);
    // A little less top, so an hour of it never tires the ear.
    const soft = ctx.createBiquadFilter();
    soft.type = "highshelf"; soft.frequency.value = 5200; soft.gain.value = -3.5;
    soft.connect(ceiling);
    this.master = gain(0, soft);
    this.music = gain(1, this.master);
    this.dry = gain(1, this.music);
    this.send = gain(1);

    this.air = new AudioWorkletNode(ctx, "air", { numberOfInputs: 0, outputChannelCount: [2] });
    this.airGain = gain(0.2, this.music);
    this.air.connect(this.airGain);
    const airSend = gain(0.25, this.send);
    this.air.connect(airSend);

    this.beds = { crickets: gain(0, this.master), birds: gain(0, this.master), drone: gain(0, this.music) };
    this.loop(bank.crickets, this.beds.crickets);
    this.loop(bank.birds, this.beds.birds);
    // The building itself: D and A, barely there, only while something moves.
    for (const [f, g] of [[73.42, 0.5], [110, 0.26], [146.83, 0.12]] as const) {
      const o = ctx.createOscillator(), low = ctx.createBiquadFilter();
      o.type = "triangle"; o.frequency.value = f; low.type = "lowpass"; low.frequency.value = 260;
      o.connect(low).connect(gain(g, this.beds.drone));
      o.start();
    }
  }

  private loop(buffer: AudioBuffer, to: AudioNode) {
    // Skip the codec's padding at both ends, and hide the seam with the loop's own noise.
    const s = this.ctx.createBufferSource();
    s.buffer = buffer; s.loop = true; s.loopStart = 0.05; s.loopEnd = buffer.duration - 0.05;
    s.connect(to);
    s.start(0, 0.05);
  }
  private roomOf(room: Room) {
    let r = this.rooms.get(room);
    if (!r) {
      const { ctx } = this, input = ctx.createGain(), output = ctx.createGain(), echo = ctx.createConvolver();
      echo.normalize = false;
      echo.buffer = makeRoom(ctx, room);
      input.gain.value = 0;
      output.gain.value = ROOMS[room].wet;
      this.send.connect(input).connect(echo).connect(output).connect(this.master);
      this.rooms.set(room, (r = { input, output }));
    }
    return r;
  }

  /** Walk into another building. The old echo rings out by itself. */
  setRoom(room: Room, when: number, seconds = 1.2) {
    if (room === this.room) return;
    if (this.room) this.roomOf(this.room).input.gain.setTargetAtTime(0, when, seconds / 3);
    this.roomOf(room).input.gain.setTargetAtTime(1, when, seconds / 3);
    this.room = room;
  }
  setScale(name: ScaleName) { this.air.port.postMessage({ steps: SCALES[name] }); }

  /** One touch. force is 0 to 1, pan -1 to 1. */
  play(note: Omit<NoteEvent, "at"> & { time?: number; pan?: number }, when = this.ctx.currentTime) {
    const v = VOICES[note.voice] ?? VOICES.stone, force = note.force ?? 0.7, loud = v.gain * (0.25 + 0.75 * force * force);
    const m = note.note ? midi(note.note) : note.step !== undefined ? stepNote(note.step, note.time ?? 0) : null;
    if (v.tuned && m !== null) {
      const [name, base] = TUNED[v.tuned].reduce((a, b) => (Math.abs(b[1] - m) < Math.abs(a[1] - m) ? b : a));
      this.clip(name, when, loud, 2 ** ((m - base) / 12), note.pan ?? 0, 900 + 9000 * force);
    }
    if (v.touch) this.clip(v.touch, when, loud * (v.touchGain ?? 1) * (v.tuned ? 1.6 : 1), v.touchRate ?? 1, note.pan ?? 0, 7000);
  }
  /** A sound from the bank by name, such as "gate" or "splash". */
  clip(name: string, when: number, gain: number, rate = 1, pan = 0, bright = 12000) {
    const c = this.bank.notes[name], { ctx } = this;
    if (!c || gain <= 0.0005) return;
    // Never more than 20 notes at once: the oldest one bows out softly.
    for (const l of this.live) if (l.stop < when) this.live.delete(l);
    if (this.live.size >= 20) {
      const old = this.live.values().next().value!;
      old.gain.gain.setTargetAtTime(0, when, 0.02);
      old.source.stop(when + 0.15);
      this.live.delete(old);
    }
    const s = ctx.createBufferSource(), g = ctx.createGain(), low = ctx.createBiquadFilter(), p = ctx.createStereoPanner(), length = c.length / rate;
    s.buffer = c.buffer; s.playbackRate.value = rate;
    low.type = "lowpass"; low.frequency.value = bright; low.Q.value = 0.3;
    p.pan.value = Math.max(-1, Math.min(1, pan)) * 0.7;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.003);
    g.gain.setValueAtTime(gain, when + Math.max(0.01, length - 0.06));
    g.gain.linearRampToValueAtTime(0, when + length);
    s.connect(low).connect(g).connect(p);
    p.connect(this.dry);
    p.connect(this.send);
    s.start(when, c.from, c.length);
    this.live.add({ stop: when + length, gain: g, source: s });
  }

  private aim(p: AudioParam, v: number, when: number, seconds: number) { p.setTargetAtTime(v, when, seconds); }
  /** The grains: how many a second, how high (0 to 1), from which side. */
  setAir(density: number, height: number, pan: number, when: number) {
    const q = this.air.parameters;
    this.aim(q.get("density")!, density, when, 0.08);
    this.aim(q.get("height")!, height, when, 0.12);
    this.aim(q.get("pan")!, pan, when, 0.12);
  }
  setRoll(amount: number, pan: number, when: number) {
    this.aim(this.air.parameters.get("roll")!, amount, when, 0.05);
    this.aim(this.air.parameters.get("rollPan")!, pan, when, 0.08);
  }
  setBed(name: "crickets" | "birds" | "drone", level: number, when: number, seconds = 1.5) { this.aim(this.beds[name].gain, level, when, seconds); }

  /** The music stops for a moment: a refusal. Echoes and crickets stay. */
  hush(seconds: number, when = this.ctx.currentTime) {
    const g = this.music.gain;
    g.cancelScheduledValues(when);
    g.setTargetAtTime(0, when, 0.05);
    g.setTargetAtTime(1, when + seconds, 0.25);
  }
  fade(to: number, seconds: number, when = this.ctx.currentTime) {
    const g = this.master.gain;
    g.cancelScheduledValues(when);
    g.setTargetAtTime(to, when, seconds / 3);
  }
}
