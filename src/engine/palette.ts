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
  const night = smooth(0.12, 0.24, time) * (1 - smooth(0.785, 0.855, time));
  const dawn = smooth(0.785, 0.855, time);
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
  "cobaltDeep", "boneDeep", "plumDeep", "mintDeep", "brickDeep", "spill", "cobaltIn", "boneIn", "plumIn", "mintIn", "brickIn", "distant",
] as const;
export type Paint = (typeof PAINTS)[number];
export const paintIndex = (p: Paint) => PAINTS.indexOf(p);

type Tones = [top: string, front: string, side: string, far: string];
const flat = (dusk: string, night: string, dawn: string) => ({ dusk: [dusk, dusk, dusk, dusk] as Tones, night: [night, night, night, night] as Tones, dawn: [dawn, dawn, dawn, dawn] as Tones });
const TONES: { [P in Paint]?: { dusk: Tones; night: Tones; dawn: Tones } } & Record<"cobalt" | "bone" | "plum" | "mint" | "brick", { dusk: Tones; night: Tones; dawn: Tones }> = {
  ground: { dusk: ["#7A2A36", "#5E1F2E", "#4A1829", "#6B2532"], night: ["#1B1436", "#120D28", "#0D0A20", "#171130"], dawn: ["#E9C3AE", "#D3A48D", "#BC8A78", "#DDB29C"] },
  cobalt: { dusk: ["#6A84F0", "#1D3FBF", "#142678", "#2E50CC"], night: ["#6584F2", "#2644BE", "#131F66", "#3455CC"], dawn: ["#93B0FF", "#1D3FBF", "#17308F", "#4F7AEE"] },
  bone: { dusk: ["#FFE4BF", "#F8F5EE", "#DBA6A6", "#FFE9CF"], night: ["#E6EAFB", "#B0B3D2", "#6A6E9C", "#BFC2DA"], dawn: ["#FFFFFF", "#9A8BBE", "#C9BCD0", "#F7CF94"] },
  plum: { dusk: ["#A05593", "#5B2A58", "#381840", "#6E3568"], night: ["#93609F", "#59326B", "#2C173B", "#6A4078"], dawn: ["#B9779F", "#5B2A58", "#411D45", "#93508A"] },
  mint: { dusk: ["#C8F2DA", "#8FD0B5", "#559590", "#A5DBC3"], night: ["#ADE2D4", "#6FA39B", "#3B666F", "#7DB2A9"], dawn: ["#E2FAEE", "#7AC3A7", "#66AB97", "#C0EDD7"] },
  brick: { dusk: ["#F28458", "#C2472F", "#83282E", "#D4583A"], night: ["#CF6C54", "#943C34", "#561F2E", "#A3463A"], dawn: ["#FBAE8C", "#C2472F", "#933327", "#EA8260"] },
  marigold: { dusk: ["#FFCB5C", "#F7B32B", "#CF7F2A", "#FBBF43"], night: ["#D9A24A", "#C08B3E", "#7F5A44", "#CC9644"], dawn: ["#FFCF66", "#F7B32B", "#D88F22", "#FBC148"] },
  sandstone: { dusk: ["#FFE6CB", "#EDC7A8", "#C4857A", "#F3D2B5"], night: ["#C9B0A8", "#A08A88", "#5F5266", "#AA948B"], dawn: ["#FFD8BC", "#DB8463", "#B4614B", "#F4B391"] },
  ink: { dusk: ["#33306B", "#221E4E", "#171438", "#2A265C"], night: ["#1C2154", "#121740", "#0C0F2C", "#171C4A"], dawn: ["#33386B", "#22264F", "#171A3A", "#2A2F5D"] },
  door: { dusk: ["#FFC861", "#FFC861", "#FFC861", "#FFC861"], night: ["#FFC861", "#FFC861", "#FFC861", "#FFC861"], dawn: ["#3E3158", "#3E3158", "#3E3158", "#3E3158"] },
  line: { dusk: ["#A8664F", "#A8664F", "#7D4440", "#A8664F"], night: ["#6A5A66", "#5C4E5C", "#403849", "#635461"], dawn: ["#8F4436", "#7A2A36", "#5E1F2E", "#863B36"] },
  /** Endless ground: the same colour as ground, but it ends at the horizon. */
  floor: { dusk: ["#7A2A36", "#5E1F2E", "#4A1829", "#6B2532"], night: ["#1B1436", "#120D28", "#0D0A20", "#171130"], dawn: ["#E9C3AE", "#D3A48D", "#BC8A78", "#DDB29C"] },
  /** Light from a doorway on the ground: the ground's own colour by day, warm at night. */
  spill: flat("#7A2A36", "#D9A04E", "#E9C3AE"),
  /** Walls on the horizon, one step darker than the ground. */
  distant: { dusk: ["#A5505A", "#5A1D2D", "#45162A", "#5A1D2D"], night: ["#3B3468", "#2A2450", "#1E1A3E", "#2A2450"], dawn: ["#F3D5C3", "#CF9E88", "#B98975", "#CF9E88"] },
  /** Openings that stay dark, and marks cut into a wall. */
  cobaltDeep: flat("#12205F", "#0D1645", "#142872"),
  boneDeep: flat("#B98A98", "#5A5C86", "#8577A3"),
  plumDeep: flat("#33133A", "#1E0E2A", "#3A1A40"),
  mintDeep: flat("#3F7F80", "#2C5059", "#468C80"),
  brickDeep: flat("#76242B", "#431A28", "#83291F"),
  water: { dusk: ["#4B3F92", "#3B3A8C", "#2B2A6C", "#4B3F92"], night: ["#1A2258", "#141A48", "#0E1236", "#1A2258"], dawn: ["#B7C7E2", "#A4B6D6", "#8CA0C6", "#B7C7E2"] },
};
/** The inside faces of an opening: the building's own tones by day, lit from within at night. */
for (const p of ["cobalt", "bone", "plum", "mint", "brick"] as const) TONES[`${p}In`] = { ...TONES[p], night: ["#FFDC92", "#FFC861", "#E2933A", "#FFC861"] };

/** Paints that light up and so ignore shadow. */
export const LIT: Paint[] = ["door"];

const table = PAINTS.map((p) => { const t = TONES[p]!; return { dusk: t.dusk.map(rgb), night: t.night.map(rgb), dawn: t.dawn.map(rgb) }; });

/** Fills a flat list with 4 tones x 3 numbers for every paint, for the shader. */
export function fillTones(out: Float32Array, m: Mood) {
  let k = 0;
  for (const t of table) for (let i = 0; i < 4; i++) for (const v of blend(m, t.dusk[i], t.night[i], t.dawn[i])) out[k++] = v;
}

/** The one shadow. Colour it is mixed towards, and how much. */
export const SHADOW = { dusk: { to: rgb("#33133F"), amount: 0.46 }, night: { to: rgb("#070920"), amount: 0.5 }, dawn: { to: rgb("#6A5C9A"), amount: 0.38 } };

/** Paints that shed their shadow at night, because the light then comes from inside. */
export const GLOWS: Paint[] = ["spill", "cobaltIn", "boneIn", "plumIn", "mintIn", "brickIn"];
