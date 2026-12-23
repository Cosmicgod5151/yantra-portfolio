// Makes the sound bank with earshot: every note, mechanism and night noise, as two small files.
//   node scripts/sound.mjs          render what is missing, then pack
//   node scripts/sound.mjs --fresh  render everything again
// Raw takes stay in shots/sound (not in git). The site gets public/sound/notes and air (webm and m4a),
// and src/audio/bank.json, which says where each sound starts.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)), raw = root + "shots/sound", out = root + "public/sound";
const tune = (name, sound, pitches, seconds, fade) => pitches.map((p) => ({ name: `${name}.${p}`, sound, pitch: p, seconds, fade }));

/** Tuned voices have a note every six half steps, so no note is stretched more than three. */
export const NOTES = [
  ...tune("stone", "note/marimba", ["D3", "Ab3", "D4", "Ab4", "D5", "Ab5"], 1.7, 0.5),
  ...tune("brass", "note/handpan", ["D3", "Ab3", "D4", "Ab4", "D5"], 2.2, 0.7),
  ...tune("wood", "note/pizzicato", ["D3", "Ab3", "D4", "Ab4", "D5"], 1.2, 0.5),
  ...tune("glass", "note/celesta", ["D5", "Ab5", "D6"], 1.8, 0.8),
  ...tune("bowl", "note/singing_bowl", ["D3", "Ab3", "D4"], 5.5, 2),
  { name: "knock", want: "a single knock on hollow wood", seconds: 0.3, fade: 0.1 },
  // The heel only. The sole lands 0.107 s later, and one touch must not click twice.
  { name: "step", want: "a single hard footstep on stone", seconds: 0.1, fade: 0.04 },
  { name: "tick", sound: "dial/click", want: "a dial turned one notch", seconds: 0.35, fade: 0.1 },
  { name: "latch", sound: "lock/latch", want: "a metal latch snapped shut", seconds: 0.35, fade: 0.1 },
  { name: "gate", recipe: "stone_door", want: "a heavy stone door grinding open", seconds: 2.6, fade: 0.8 },
  { name: "thud", sound: "heavy_drop/floor", want: "something very heavy dropped on a hard floor", seconds: 0.9, fade: 0.4 },
  { name: "drop", sound: "water/drop", want: "a single drop of water", seconds: 0.4, fade: 0.1 },
  { name: "splash", sound: "splash/plunge", want: "something small plunging into water", seconds: 0.9, fade: 0.3 },
];
const AIR = [
  { name: "crickets", sound: "night/crickets", want: "crickets chirping at night in the countryside, a seamless loop of 16 seconds", loop: true },
  { name: "birds", sound: "forest/morning", want: "birds singing in a forest, a seamless loop of 20 seconds", loop: true },
];

const run = (cmd, args) => new Promise((ok, no) => {
  const p = spawn(cmd, args, { env: { ...process.env, EARSHOT_THREADS: "2" } });
  let log = "";
  p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d));
  p.on("close", (code) => (code ? no(new Error(log)) : ok(log)));
});
if (process.argv.includes("--fresh")) rmSync(raw, { recursive: true, force: true });
mkdirSync(raw, { recursive: true });
mkdirSync(out, { recursive: true });

const missing = [...NOTES, ...AIR].filter((s) => !existsSync(`${raw}/${s.name}.wav`));
const queue = [...missing];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let s; (s = queue.shift()); ) {
    const args = ["make", s.want ?? `a ${s.name.split(".")[0]} note`, "-o", `${raw}/${s.name}.wav`];
    if (s.recipe) args.splice(1, 1, "--recipe", s.recipe);
    if (s.sound) args.push("--sound", s.sound);
    if (s.pitch) args.push("--pitch", s.pitch);
    const said = (await run("earshot", args)).split("\n").find((l) => l.includes(".wav")) ?? "";
    console.log(said.replace(raw + "/", "").trim());
    if (!said.includes("clean")) console.warn(`  check ${s.name}: earshot did not call it clean`);
  }
}));

const ff = (args) => { const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }); if (r.status) throw new Error(r.stderr); return r; };
const peak = (f) => Number(/max_volume: (-?[\d.]+) dB/.exec(spawnSync("ffmpeg", ["-hide_banner", "-i", f, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr)?.[1] ?? 0);
/** What ffmpeg says about a sound as it will be packed: one channel, cut to length. */
const hear = (f, seconds, how) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", `pan=mono|c0=c0,atrim=0:${seconds},apad=pad_dur=1,${how}`, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 26 }).stderr;
const loudness = (f, seconds) => Math.max(...[...hear(f, seconds, "ebur128").matchAll(/ M:\s*(-?[\d.]+)/g)].map((m) => Number(m[1])));
const top = (f, seconds) => Number(/max_volume: (-?[\d.]+) dB/.exec(hear(f, seconds, "volumedetect"))[1]);
const bank = { version: "", notes: {}, air: {} };
const GAP = 0.12, RATE = 48000;
let at = 0.05;
const inputs = [], chain = [];
NOTES.forEach((s, i) => {
  const file = `${raw}/${s.name}.wav`, gain = s.pitch ? -16 - loudness(file, s.seconds) : -1 - top(file, s.seconds), n = Math.round(s.seconds * RATE);
  inputs.push("-i", file);
  // Notes are equally loud (-16 LUFS), mechanisms equally high. One channel, because folding two can cancel a note:
  // the marimba's D5 lost 8 dB that way. Cut with a soft end, then a little silence so neighbours never leak in.
  chain.push(`[${i}]aresample=${RATE},pan=mono|c0=c0,volume=${gain.toFixed(2)}dB,atrim=0:${s.seconds},apad=whole_len=${n},afade=t=out:st=${s.seconds - s.fade}:d=${s.fade}:curve=qsin,apad=pad_dur=${GAP}[n${i}]`);
  bank.notes[s.name] = [Math.round(at * 1e4) / 1e4, s.seconds];
  at += n / RATE + GAP;
});
ff([...inputs, "-filter_complex", `anullsrc=r=${RATE}:cl=mono:d=0.05[s];${chain.join(";")};[s]${NOTES.map((_, i) => `[n${i}]`).join("")}concat=n=${NOTES.length + 1}:v=0:a=1[o]`, "-map", "[o]", `${raw}/notes.wav`]);
ff(["-i", `${raw}/notes.wav`, "-c:a", "libopus", "-b:a", "56k", "-application", "audio", `${out}/notes.webm`]);
ff(["-i", `${raw}/notes.wav`, "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", `${out}/notes.m4a`]);
for (const s of AIR) {
  const f = `${raw}/${s.name}.wav`, seconds = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout);
  // The loop's end is played again at the start, so the player can cross-fade over any codec padding.
  ff(["-i", f, "-af", `volume=${(-10 - peak(f)).toFixed(2)}dB`, "-ar", String(RATE), "-c:a", "libopus", "-b:a", "48k", `${out}/${s.name}.webm`]);
  ff(["-i", f, "-af", `volume=${(-10 - peak(f)).toFixed(2)}dB`, "-ar", String(RATE), "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", `${out}/${s.name}.m4a`]);
  bank.air[s.name] = Math.round(seconds * 1e3) / 1e3;
}
// Browsers keep these files for a year, so a new bank needs a new address.
bank.version = ["notes", ...AIR.map((s) => s.name)].reduce((h, n) => h.update(readFileSync(`${out}/${n}.webm`)), createHash("sha1")).digest("hex").slice(0, 8);
writeFileSync(root + "src/audio/bank.json", JSON.stringify(bank, null, 1) + "\n");
const kb = (f) => Math.round(statSync(`${out}/${f}`).size / 1024);
console.log(`notes ${kb("notes.webm")} KB (m4a ${kb("notes.m4a")}), crickets ${kb("crickets.webm")} KB, birds ${kb("birds.webm")} KB, ${at.toFixed(1)} s of notes`);
