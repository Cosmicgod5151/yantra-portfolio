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
 * Paints. Each has three clean tones per shape, the way a poster artist mixes three inks and no more:
 * the top, the front and the dark side. Whatever stands in shadow borrows the next darker ink.
 * The fourth tone is the side towards the light, seen on round shapes and in the edges of a carving.
 * Written by hand for dusk, night and dawn.
 */
export const PAINTS = [
  "ground", "floor", "cobalt", "bone", "plum", "mint", "brick", "marigold", "sandstone", "ink",
  "pink", "pine", "peach", "door", "lamp", "trail", "line", "far", "water",
] as const;
export type Paint = (typeof PAINTS)[number];
export const paintIndex = (p: Paint) => PAINTS.indexOf(p);

type Tones = [top: string, front: string, light: string, dark: string];
type Hours = { dusk: Tones; night: Tones; dawn: Tones };
const flat = (c: string): Tones => [c, c, c, c];
const GROUND: Hours = {
  dusk: ["#7A2A36", "#5E1F2E", "#6B2532", "#4A1829"],
  night: ["#1B1436", "#120D28", "#171130", "#0D0A20"],
  dawn: ["#E9C3AE", "#D3A48D", "#DDB29C", "#BC8A78"],
};
const TONES: Record<Paint, Hours> = {
  ground: GROUND,
  /** Endless ground: the same colours, but it ends at the horizon. */
  floor: GROUND,
  cobalt: {
    dusk: ["#5B78E0", "#1D3FBF", "#3657D8", "#152A80"],
    night: ["#4463D8", "#1C38A6", "#2C4BC2", "#111F63"],
    dawn: ["#5F7FEE", "#1D3FBF", "#3A5BDC", "#17308F"],
  },
  bone: {
    dusk: ["#FFFFFF", "#F8F5EE", "#FFF1D6", "#C596AF"],
    night: ["#E2E2F0", "#BDBCD2", "#D0CFE2", "#6E6C98"],
    dawn: ["#FFFFFF", "#F8F5EE", "#FFF4E2", "#C3BAD2"],
  },
  plum: {
    dusk: ["#8E4F82", "#5B2A58", "#763C6E", "#3A183E"],
    night: ["#6C4480", "#4C2860", "#5C3570", "#2A163E"],
    dawn: ["#87507F", "#5B2A58", "#733E6E", "#3E1C46"],
  },
  mint: {
    dusk: ["#C6EEDA", "#8FD0B5", "#B0E3C8", "#4C918F"],
    night: ["#96CCC0", "#6CA29C", "#80B7AF", "#38646F"],
    dawn: ["#BDEAD6", "#8FD0B5", "#A9DFC7", "#5FA495"],
  },
  brick: {
    dusk: ["#EA7A53", "#C2472F", "#DC6442", "#852830"],
    night: ["#BC5A48", "#983C33", "#AA4A3E", "#581F31"],
    dawn: ["#DE7358", "#C2472F", "#D25F45", "#8F3329"],
  },
  marigold: {
    dusk: ["#FFD877", "#F7B32B", "#FFC853", "#CA7428"],
    night: ["#FFCB66", "#EDAA38", "#F7BC50", "#8F5F3E"],
    dawn: ["#FFD877", "#F7B32B", "#FFC853", "#D48A20"],
  },
  sandstone: {
    dusk: ["#FCE6D0", "#EDC7A8", "#F8DABF", "#C48070"],
    night: ["#DCC5BC", "#BFA59C", "#CEB5AC", "#6E5E76"],
    dawn: ["#F6BD9F", "#DB8463", "#E99C7A", "#AC5847"],
  },
  ink: {
    dusk: ["#3B3879", "#221E4E", "#2E2A64", "#171438"],
    night: ["#222862", "#121740", "#1A2052", "#0B0E2A"],
    dawn: ["#3D4278", "#22264F", "#2F3463", "#171A3A"],
  },
  pink: {
    dusk: ["#FFCBD2", "#F6A6B2", "#FCBCC5", "#BC6A8A"],
    night: ["#F5B4C0", "#E397A6", "#ECA6B4", "#7E4B6C"],
    dawn: ["#FFCBD2", "#F6A6B2", "#FCBCC5", "#CB7C92"],
  },
  pine: {
    dusk: ["#33705B", "#1F4A3D", "#2A5D4C", "#112C30"],
    night: ["#275A50", "#17403A", "#1F4D45", "#0B2329"],
    dawn: ["#37745F", "#1F4A3D", "#2B5F4E", "#15352F"],
  },
  peach: {
    dusk: ["#FFF1E4", "#F9DCC6", "#FEE9D8", "#CF9A90"],
    night: ["#F3DACB", "#DFC2B2", "#E9CFC0", "#84697A"],
    dawn: ["#FFF1E4", "#F9DCC6", "#FEE9D8", "#D2A394"],
  },
  /** Doorways: dark by day, lit at night. */
  door: { dusk: flat("#2C1640"), night: flat("#FFC861"), dawn: flat("#3A2F57") },
  /** The first lamps, already lit at dusk. */
  lamp: { dusk: flat("#FFC861"), night: flat("#FFC861"), dawn: flat("#3A2F57") },
  /** The streak behind the falling star. */
  trail: { dusk: flat("#FFD9CF"), night: flat("#FFE6DA"), dawn: flat("#FFFFFF") },
  /** Engraved marks on sandstone. */
  line: { dusk: ["#A8664F", "#A8664F", "#A8664F", "#7D4440"], night: ["#6A5A66", "#5C4E5C", "#5C4E5C", "#403849"], dawn: ["#8F4436", "#7A2A36", "#7A2A36", "#5E1F2E"] },
  /** Silhouettes at the horizon. */
  far: { dusk: flat("#E58F34"), night: flat("#30336C"), dawn: flat("#F2BFA3") },
  water: { dusk: ["#4B3F92", "#3B3A8C", "#4B3F92", "#2B2A6C"], night: ["#1A2258", "#141A48", "#1A2258", "#0E1236"], dawn: ["#B7C7E2", "#A4B6D6", "#B7C7E2", "#8CA0C6"] },
};
/** Paints that shine and so ignore shadow. */
export const LIT: Paint[] = ["door", "lamp", "trail"];

/** Numbers per paint for the shader: top, front, right side, left side, dark. The sides swap as the light crosses. */
export const TONES_PER_PAINT = 5;
const table = PAINTS.map((p) => {
  const five = ([top, front, light, dark]: Tones) => [top, front, dark, light, dark].map(rgb);
  return { dusk: five(TONES[p].dusk), night: five(TONES[p].night), dawn: five(TONES[p].dawn) };
});

/** Fills a flat list with 5 tones x 3 numbers for every paint, for the shader. */
export function fillTones(out: Float32Array, m: Mood) {
  let k = 0;
  for (const t of table) for (let i = 0; i < TONES_PER_PAINT; i++) for (const v of blend(m, t.dusk[i], t.night[i], t.dawn[i])) out[k++] = v;
}
