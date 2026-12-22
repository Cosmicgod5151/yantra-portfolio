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
 * Paints. Each has three clean tones per shape: the top, the face towards us and the side.
 * The fourth tone is the other side, seen on round shapes. Written by hand for dusk, night and dawn.
 */
export const PAINTS = [
  "ground", "cobalt", "bone", "plum", "mint", "brick", "marigold", "sandstone", "ink", "door", "line", "water", "floor",
] as const;
export type Paint = (typeof PAINTS)[number];
export const paintIndex = (p: Paint) => PAINTS.indexOf(p);

type Tones = [top: string, front: string, side: string, far: string];
const TONES: Record<Paint, { dusk: Tones; night: Tones; dawn: Tones }> = {
  ground: { dusk: ["#7A2A36", "#5E1F2E", "#4A1829", "#6B2532"], night: ["#1B1436", "#120D28", "#0D0A20", "#171130"], dawn: ["#E9C3AE", "#D3A48D", "#BC8A78", "#DDB29C"] },
  cobalt: { dusk: ["#4A64D6", "#1D3FBF", "#142A85", "#2E50CC"], night: ["#2F4FC4", "#1A3096", "#121F63", "#2440AC"], dawn: ["#5273E8", "#1D3FBF", "#17308F", "#3558D6"] },
  bone: { dusk: ["#FFF6E2", "#F8F5EE", "#D8A9A0", "#FFE9CF"], night: ["#C9CCE0", "#A9ABC4", "#6C6F96", "#B9BCD2"], dawn: ["#FFFFFF", "#F8F5EE", "#D3C7CC", "#FDEFE2"] },
  plum: { dusk: ["#84427A", "#5B2A58", "#3B1A40", "#6E3568"], night: ["#543061", "#40234F", "#291736", "#4A2A58"], dawn: ["#7C4577", "#5B2A58", "#411D45", "#6B3667"] },
  mint: { dusk: ["#B9E6CF", "#8FD0B5", "#5B9C93", "#A5DBC3"], night: ["#83B7AE", "#689A93", "#406A70", "#75A8A0"], dawn: ["#B4E5D0", "#8FD0B5", "#66AB97", "#A2DAC3"] },
  brick: { dusk: ["#E26A45", "#C2472F", "#872B2C", "#D4583A"], night: ["#A34638", "#873630", "#56232F", "#953E34"], dawn: ["#D9674E", "#C2472F", "#933327", "#CE573E"] },
  marigold: { dusk: ["#FFCB5C", "#F7B32B", "#CF7F2A", "#FBBF43"], night: ["#D9A24A", "#C08B3E", "#7F5A44", "#CC9644"], dawn: ["#FFCF66", "#F7B32B", "#D88F22", "#FBC148"] },
  sandstone: { dusk: ["#F8DCC2", "#EDC7A8", "#C98E78", "#F3D2B5"], night: ["#B7A096", "#9C877F", "#655A68", "#AA948B"], dawn: ["#F2B596", "#DB8463", "#B4614B", "#E79C7C"] },
  ink: { dusk: ["#33306B", "#221E4E", "#171438", "#2A265C"], night: ["#1C2154", "#121740", "#0C0F2C", "#171C4A"], dawn: ["#33386B", "#22264F", "#171A3A", "#2A2F5D"] },
  door: { dusk: ["#3A1D4A", "#3A1D4A", "#3A1D4A", "#3A1D4A"], night: ["#FFC861", "#FFC861", "#FFC861", "#FFC861"], dawn: ["#3E3158", "#3E3158", "#3E3158", "#3E3158"] },
  line: { dusk: ["#A8664F", "#A8664F", "#7D4440", "#A8664F"], night: ["#6A5A66", "#5C4E5C", "#403849", "#635461"], dawn: ["#8F4436", "#7A2A36", "#5E1F2E", "#863B36"] },
  /** Endless ground: the same colour as ground, but it ends at the horizon. */
  floor: { dusk: ["#7A2A36", "#5E1F2E", "#4A1829", "#6B2532"], night: ["#1B1436", "#120D28", "#0D0A20", "#171130"], dawn: ["#E9C3AE", "#D3A48D", "#BC8A78", "#DDB29C"] },
  water: { dusk: ["#4B3F92", "#3B3A8C", "#2B2A6C", "#4B3F92"], night: ["#1A2258", "#141A48", "#0E1236", "#1A2258"], dawn: ["#B7C7E2", "#A4B6D6", "#8CA0C6", "#B7C7E2"] },
};
/** Paints that light up and so ignore shadow. */
export const LIT: Paint[] = ["door"];

const table = PAINTS.map((p) => ({ dusk: TONES[p].dusk.map(rgb), night: TONES[p].night.map(rgb), dawn: TONES[p].dawn.map(rgb) }));

/** Fills a flat list with 4 tones x 3 numbers for every paint, for the shader. */
export function fillTones(out: Float32Array, m: Mood) {
  let k = 0;
  for (const t of table) for (let i = 0; i < 4; i++) for (const v of blend(m, t.dusk[i], t.night[i], t.dawn[i])) out[k++] = v;
}

/** The one shadow. Colour it is mixed towards, and how much. */
export const SHADOW = { dusk: { to: rgb("#33133F"), amount: 0.46 }, night: { to: rgb("#070920"), amount: 0.5 }, dawn: { to: rgb("#6A5C9A"), amount: 0.38 } };
