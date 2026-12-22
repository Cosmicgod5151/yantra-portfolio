// Titles set the way a letterpress poster is set: every line is as wide as the column, and what
// changes to make it fit is the cut of the letters, from narrow (75) to wide (125). The size stays the same.
// All of it is worked out when the page is built, so the browser only gets plain text and three numbers per line.
import table from "./title-widths.json" with { type: "json" };

const letters = table.letters as unknown as Record<string, number[][]>, pairs = table.pairs as Record<string, number[]>;
export const NARROW = 75, WIDE = 125;

/** A value given for the cuts 75, 100 and 125, at any cut between them. */
const between = (v: number[], cut: number) => (cut <= 100 ? v[0] + ((v[1] - v[0]) * (cut - 75)) / 25 : v[1] + ((v[2] - v[1]) * (cut - 100)) / 25) / 1000;
const letter = (c: string) => letters[c] ?? letters.n;
const step = (c: string, cut: number) => between(letter(c).map((v) => v[0]), cut);
/** Empty space before the ink of a letter, so that a straight stem and a slanted A both start on the edge. */
const before = (c: string, cut: number) => between(letter(c).map((v) => v[1]), cut);
const after = (c: string, cut: number) => between(letter(c).map((v) => v[2]), cut);

/** Width of a line from its first ink to its last, as a multiple of the type size. */
export function inkWidth(text: string, cut: number): number {
  let w = -before(text[0], cut) - after(text[text.length - 1], cut);
  for (let i = 0; i < text.length; i++) w += step(text[i], cut) + (pairs[text.slice(i, i + 2)] ? between(pairs[text.slice(i, i + 2)], cut) : 0);
  return w;
}

export interface Line {
  text: string;
  /** How wide the letters are cut, 75 to 125. */
  cut: number;
  /** A hair of space between the letters, for lines that the widest or narrowest cut just misses. */
  space: number;
  /** How far to pull the line left, so its ink starts on the edge. */
  pull: number;
}
export interface Title {
  /** The width of the lines, as a multiple of the type size: type size = column / em. */
  em: number;
  lines: Line[];
}

const MOST_SPACE = 0.014;
function set(text: string, em: number): Line {
  let lo = NARROW, hi = WIDE;
  if (inkWidth(text, lo) >= em) hi = lo;
  else if (inkWidth(text, hi) <= em) lo = hi;
  else for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (inkWidth(text, mid) < em) lo = mid; else hi = mid; }
  const cut = Math.round(lo * 10) / 10, missing = (em - inkWidth(text, cut)) / Math.max(1, text.length - 1);
  // A short word can't fill the column whatever we do: leave it as it is.
  const space = missing > MOST_SPACE * 1.5 ? 0 : Math.max(-MOST_SPACE, Math.min(MOST_SPACE, missing));
  return { text, cut, space: Math.round(space * 1e4) / 1e4, pull: Math.round(before(text[0], cut) * 1e4) / 1e4 };
}

/** Every way to break words over a number of lines, keeping their order. */
function* breaks(words: string[], lines: number): Generator<string[]> {
  if (lines === 1) return yield [words.join(" ")];
  for (let i = 1; i <= words.length - lines + 1; i++) for (const rest of breaks(words.slice(i), lines - 1)) yield [words.slice(0, i).join(" "), ...rest];
}

/**
 * Fits a title to its column. em is the size wanted: with 4.4, a column of 440 px gets type of 100 px.
 * Pass lines to choose the breaks yourself; otherwise the best ones are found.
 */
export function fitTitle(title: string, em = 4.4, lines?: string[]): Title {
  const words = title.trim().split(/\s+/), options = lines ? [lines] : [1, 2, 3, 4].filter((n) => n <= words.length).flatMap((n) => [...breaks(words, n)]);
  let best: { cost: number; em: number; lines: string[] } | undefined;
  for (const o of options) {
    const least = Math.max(...o.map((t) => inkWidth(t, NARROW))), most = Math.min(...o.map((t) => inkWidth(t, WIDE)));
    // One line that can't fill the column stays shorter. Several lines must end together.
    const at = o.length === 1 && most < em ? em : least <= most ? Math.min(most, Math.max(least, em)) : (least + most) / 2;
    const uneven = Math.max(0, least / most - 1), cost = Math.abs(Math.log(at / em)) * 3 + uneven * 6 + o.length * 0.04 + (o.length === 1 ? Math.max(0, 1 - most / em) * 0.3 : 0);
    if (!best || cost < best.cost) best = { cost, em: at, lines: o };
  }
  return { em: Math.round(best!.em * 1e4) / 1e4, lines: best!.lines.map((t) => set(t, best!.em)) };
}
