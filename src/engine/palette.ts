// Every colour on the site. The world works in plain sRGB numbers, so a hex code here is
// exactly the colour on screen: no lighting model, no tone mapping.
import { clamp, smooth } from "./math.ts";

export type RGB = [number, number, number];
export const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const HEX = {
  vermilion: "#E5372A", deepVermilion: "#C4281C", cobalt: "#1D3FBF", bone: "#F8F5EE", plum: "#5B2A58", mint: "#8FD0B5",
  brick: "#C2472F", marigold: "#F7B32B", sandstone: "#EDC7A8", ink: "#121740",
} as const;

export const SKY = {
  dusk: ["#3B3A8C", "#8A3F7E", "#D9566B", "#F2884B", "#F7B32B"].map(rgb),
  night: ["#121740", "#181F50", "#20275C", "#2A3068", "#3A3D78"].map(rgb),
  dawn: ["#C6D1E6", "#D6DDEB", "#E4E8EF", "#F5E0D8", "#F9CDB2"].map(rgb),
};
export const GRAINS = {
  night: ["#F3E3C3", "#C4D2FF", "#FFB9CB", "#FFD894", "#B2EAD2"].map(rgb),
  dawn: ["#2B22C9", "#1D3FBF", "#E24B7C", "#EE9A12", "#157A60"].map(rgb),
};

/** How much of dusk, night and dawn there is at a time of night. Always adds up to 1. */
export function mood(time: number) {
  const night = smooth(0.12, 0.24, time) * (1 - smooth(0.76, 0.88, time));
  const dawn = smooth(0.76, 0.88, time);
  return { dusk: clamp(1 - night - dawn), night, dawn };
}
export type Mood = ReturnType<typeof mood>;
export const blend = (m: Mood, dusk: RGB, night: RGB, dawn: RGB): RGB =>
  [0, 1, 2].map((i) => dusk[i] * m.dusk + night[i] * m.night + dawn[i] * m.dawn) as RGB;

/**
 * One of the five sky bands, 0 at the top. Night doesn't fade in over the sunset, which would turn it brown:
 * the sunset sinks. Each band takes the colour of the one above it, until the last warm one is below the horizon.
 */
const SINKING = [...SKY.night, ...SKY.dusk];
export function skyBand(i: number, m: Mood): RGB {
  if (m.dawn > 0) return mix(SKY.night[i], SKY.dawn[i], m.dawn);
  const at = i + m.dusk * 5, k = Math.min(Math.floor(at), SINKING.length - 2);
  return mix(SINKING[k], SINKING[k + 1], at - k);
}

/**
 * Paints. The light stands behind the world, so every shape shows us its shaded face. Five flat tones each,
 * chosen by hand for dusk, night and dawn: the top in the light, the face towards us (the paint's own
 * colour), the side that catches the light, the side that doesn't, and the top when something shades it.
 */
export const PAINTS = [
  "ground", "cobalt", "bone", "plum", "mint", "brick", "marigold", "sandstone", "ink", "door", "line", "water", "floor", "gate", "dial",
] as const;
export type Paint = (typeof PAINTS)[number];
export const paintIndex = (p: Paint) => PAINTS.indexOf(p);

type Tones = [top: string, front: string, lit: string, dark: string, shade: string];
/** Tones for each paint. */
export const TONE_COUNT = 5;
const flat = (c: string): Tones => [c, c, c, c, c];
const TONES: Record<Paint, { dusk: Tones; night: Tones; dawn: Tones }> = {
  ground: { dusk: ["#6E2A54", "#54204A", "#7E3260", "#32123A", "#32123A"], night: ["#2A2358", "#1A1540", "#241D4C", "#100C28", "#100C28"], dawn: ["#F0CDB6", "#D9AE9C", "#E8BFA8", "#B98F92", "#C79FA6"] },
  cobalt: { dusk: ["#8D9DFF", "#1D3FBF", "#4C66E8", "#13267A", "#3044A6"], night: ["#3D58CC", "#172A86", "#2A43AE", "#0E1A58", "#1A2A78"], dawn: ["#8FA8FF", "#1D3FBF", "#5474EE", "#17308F", "#3A53B4"] },
  bone: { dusk: ["#FFF6E2", "#F3DCD0", "#FFF0D2", "#B58A9E", "#C49DB0"], night: ["#B9BEDD", "#8D91B7", "#A6ABCE", "#595D88", "#5D618D"], dawn: ["#FFFFFF", "#F8F5EE", "#FFFDF6", "#C6BDD0", "#CDC4D6"] },
  plum: { dusk: ["#A85A94", "#5B2A58", "#8A477D", "#371A3C", "#44204A"], night: ["#5E3872", "#352048", "#4A2C5E", "#1F1330", "#271739"], dawn: ["#94598D", "#5B2A58", "#7D4679", "#43204A", "#59335D"] },
  mint: { dusk: ["#D9F2D3", "#84C6B0", "#BFE8C8", "#4A8785", "#5F9C98"], night: ["#7DB3B0", "#4C8087", "#659A9C", "#2F5767", "#375F6E"], dawn: ["#C8F1E0", "#8FD0B5", "#ACE2CD", "#62A595", "#7DB5AE"] },
  brick: { dusk: ["#F29468", "#B8452F", "#E27247", "#74272C", "#873235"], night: ["#8F4643", "#642E3A", "#79393E", "#3F1E2E", "#4A2434"], dawn: ["#E3A48F", "#B0523F", "#C97560", "#7F3A35", "#A3645F"] },
  marigold: { dusk: ["#FFE08E", "#F2A92E", "#FFC852", "#B4632C", "#BE763E"], night: ["#B98F54", "#8A6548", "#A17A4E", "#5B4140", "#644844"], dawn: ["#FFE397", "#F7B32B", "#FFCD61", "#C98020", "#D4984C"] },
  sandstone: { dusk: ["#FFEBD2", "#E8BD9F", "#FBDDBE", "#AE776D", "#BC8B80"], night: ["#A9979E", "#7C6E7D", "#93828D", "#4C435B", "#554B62"], dawn: ["#F8C5A7", "#DB8463", "#ECA584", "#AB5A47", "#BC7262"] },
  ink: { dusk: ["#4A3F86", "#221E4E", "#38316E", "#151233", "#1B173F"], night: ["#232A62", "#121740", "#1B2150", "#0B0E2A", "#0E1232"], dawn: ["#474C86", "#22264F", "#363B6E", "#171A3A", "#2A2F5D"] },
  door: { dusk: flat("#35183F"), night: flat("#FFC861"), dawn: flat("#3A2C56") },
  line: { dusk: flat("#A3604F"), night: flat("#4B4159"), dawn: flat("#8A3B36") },
  water: { dusk: ["#5B4C9E", "#3B3A8C", "#4B4496", "#2B2A6C", "#33317C"], night: ["#1C2560", "#141A48", "#182052", "#0E1236", "#10153E"], dawn: ["#BFD0E8", "#A4B6D6", "#B4C5E0", "#8CA0C6", "#9DB0D0"] },
  /** Endless ground: the same colour as ground, but it ends at the horizon. */
  floor: { dusk: ["#6E2A54", "#54204A", "#7E3260", "#32123A", "#32123A"], night: ["#2A2358", "#1A1540", "#241D4C", "#100C28", "#100C28"], dawn: ["#F0CDB6", "#D9AE9C", "#E8BFA8", "#B98F92", "#C79FA6"] },
  /** The inside of an opening: caught by the low sun at dusk, lit from within at night, plain stone in the morning. */
  gate: { dusk: ["#FFE6C0", "#1D3FBF", "#FBB98C", "#13267A", "#FFE6C0"], night: ["#FFDC92", "#E99C38", "#F0AA45", "#E2933A", "#FFDC92"], dawn: ["#9DB3FF", "#1D3FBF", "#5474EE", "#17308F", "#9DB3FF"] },
  /** Marks cut into the ground. */
  dial: { dusk: flat("#84386A"), night: flat("#393072"), dawn: flat("#E0B39D") },
};
TONES.dial.dusk[4] = "#43194A"; TONES.dial.night[4] = "#1C1742"; TONES.dial.dawn[4] = "#B48B96";
/** Paints that light up and so ignore shadow. */
export const LIT: Paint[] = ["door", "gate"];

if (typeof location !== "undefined") for (const o of (new URLSearchParams(location.search).get("p") ?? "").split(",").filter(Boolean)) { const [k, v] = o.split(":"), [paint, when, i] = k.split("."); TONES[paint as Paint][when as "dusk"][Number(i)] = "#" + v; } // DEBUG
const table = PAINTS.map((p) => ({ dusk: TONES[p].dusk.map(rgb), night: TONES[p].night.map(rgb), dawn: TONES[p].dawn.map(rgb) }));

/** Fills a flat list with 5 tones x 3 numbers for every paint, for the shader. */
export function fillTones(out: Float32Array, m: Mood) {
  let k = 0;
  for (const t of table) for (let i = 0; i < TONE_COUNT; i++) for (const v of blend(m, t.dusk[i], t.night[i], t.dawn[i])) out[k++] = v;
}
/** One tone of a paint right now, for anything that isn't built by a Mason. */
export const toneNow = (paint: Paint, tone: number, m: Mood): RGB => { const t = table[paintIndex(paint)]; return blend(m, t.dusk[tone], t.night[tone], t.dawn[tone]); };
