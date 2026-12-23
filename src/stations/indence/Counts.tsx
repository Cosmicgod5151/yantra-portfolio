// Numbers counted straight from the exported data when the page is built, so nobody can mistype one.
import claims from "../../../public/data/indence-claims.json";
import ranks from "../../../public/data/indence-ranks.json";
import runs from "../../../public/data/indence-runs.json";

const all = runs.answered.candidates, last = (v: number | null) => v ?? Infinity;
/** The chosen passage that searching by meaning alone would have put far down the list. */
const odd = all.filter((c) => c.chosen).reduce((a, b) => (b.meaningRank - b.wordRank > a.meaningRank - a.wordRank ? b : a));
const th = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const BEFORE = 5, AFTER = 6, top = (k: number) => ranks.rows.filter((r) => last(r[k]) <= 10).length;

const COUNTS: Record<string, [text: string | number, file: string]> = {
  outlierMeaning: [th(odd.meaningRank), "indence-runs.json"],
  outlierWord: [th(odd.wordRank), "indence-runs.json"],
  otherPatients: [all.filter((c) => !c.rightPatients).length, "indence-runs.json"],
  studies: [claims.passages.length, "indence-claims.json"],
  topTenBefore: [top(BEFORE), "indence-ranks.json"],
  topTenAfter: [top(AFTER), "indence-ranks.json"],
};
export function Count({ id }: { id: string }) {
  const found = COUNTS[id];
  if (!found) throw new Error(`Nothing counts "${id}".`);
  return <strong className="count" data-real={`public/data/${found[1]}`}>{found[0]}</strong>;
}
