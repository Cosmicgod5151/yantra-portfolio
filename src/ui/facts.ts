export interface FactEntry { id: string; value: number; say: string; source: { file: string; where?: string; url?: string } }

/** The number the way the fact's own sentence writes it: 0.807 is "80.7%", 17530 is "17,530". */
export function factText({ value, say }: FactEntry): string {
  const found = say.match(/\d[\d,]*(?:\.\d+)?%?/g) ?? [];
  let best = "", near = Infinity;
  for (const text of found) {
    const n = Number(text.replace(/[,%]/g, "")) / (text.endsWith("%") ? 100 : 1), off = Math.abs(n - value) / Math.max(Math.abs(value), 1e-9);
    if (off < near) { near = off; best = text; }
  }
  if (near > 0.05) throw new Error(`The sentence for this fact doesn't contain its number: "${say}" (${value})`);
  return best;
}
