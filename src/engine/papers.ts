// The 17,530 papers behind the grains. Grain i is always the same paper.
import { signal } from "./signal";

export interface Papers {
  count: number;
  /** Star chart, spread to fill a rectangle: x and y from -1 to 1. */
  star: Float32Array;
  topic: Uint8Array;
  /** Which of the five pigments: 0 to 4. */
  family: Uint8Array;
  year: Uint16Array;
  topics: { id: string; name: string; count: number }[];
  paperUrl: string;
}
interface Meta { count: number; scale: number; layout: Record<"cloud" | "sky" | "year" | "topic" | "study", { offset: number }>; topics: Papers["topics"]; paperUrl: string }

/** Same grouping as scripts/lib/papers.mjs. */
const FAMILY: Record<string, number> = { other: 0, bowel: 1, stomach: 1, liver: 1, pancreas: 1, breast: 2, gynae: 2, lung: 3, headneck: 3, brain: 3, skin: 3, blood: 4, prostate: 4, urinary: 4 };

export const papers = signal<Papers | null>(null);
let loading: Promise<Papers> | null = null;

export function loadPapers() {
  return (loading ??= (async () => {
    const [meta, buf]: [Meta, ArrayBuffer] = await Promise.all([
      fetch("/data/papers.json").then((r) => r.json()),
      fetch("/data/papers.bin").then((r) => r.arrayBuffer()),
    ]);
    const n = meta.count, sky = new Int16Array(buf, meta.layout.sky.offset, n * 2), topic = new Uint8Array(buf, meta.layout.topic.offset, n);
    const star = new Float32Array(n * 2);
    // The chart is a disc, crowded in the middle. Even it out from the centre, then stretch it into a
    // rectangle so the sky has no empty corners. Neighbours stay neighbours.
    const far = Float32Array.from({ length: n }, (_, i) => Math.hypot(sky[i * 2], sky[i * 2 + 1]) || 1), rank = new Float32Array(n);
    Uint32Array.from(far.keys()).sort((i, j) => far[i] - far[j]).forEach((i, k) => { rank[i] = Math.sqrt((k + 0.5) / n) * 0.9995; });
    for (let i = 0; i < n; i++) {
      // Disc to square without squeezing any part (Shirley and Chiu's concentric map, backwards).
      const x = sky[i * 2], y = sky[i * 2 + 1], r = rank[i], turn = Math.atan2(y, x) / (Math.PI / 4), flat = Math.abs(x) >= Math.abs(y);
      const a = flat ? (x >= 0 ? turn : Math.abs(turn) - 4 && (turn > 0 ? 4 - turn : -4 - turn)) : y >= 0 ? 2 - turn : turn + 2;
      const sx = flat ? (x >= 0 ? r : -r) : r * a, sy = flat ? r * a : y >= 0 ? r : -r;
      // On its own that map turns every arc of papers into a ruler-straight row. Meet it halfway with one that bends.
      const u = Math.cos(Math.atan2(y, x)) * r, v = Math.sin(Math.atan2(y, x)) * r, root = (n: number) => Math.sqrt(Math.max(0, n)) / 2, q = u * u - v * v, k = 2 * Math.SQRT2;
      star[i * 2] = (sx + root(2 + q + k * u) - root(2 + q - k * u)) / 2;
      star[i * 2 + 1] = (sy + root(2 - q + k * v) - root(2 - q - k * v)) / 2;
    }
    const all: Papers = {
      count: n, star, topic, family: Uint8Array.from(topic, (t) => FAMILY[meta.topics[t].id]),
      year: new Uint16Array(buf, meta.layout.year.offset, n), topics: meta.topics, paperUrl: meta.paperUrl,
    };
    papers.set(all);
    return all;
  })());
}

const titles = new Map<number, Promise<[string, string][]>>();
/** A paper's title and link. Fetches 1,000 titles at a time, only when someone points at a star. */
export async function paper(i: number) {
  const file = Math.floor(i / 1000);
  if (!titles.has(file)) titles.set(file, fetch(`/data/titles/${String(file).padStart(2, "0")}.json`).then((r) => r.json()));
  const p = papers.value!, [title, pmc] = (await titles.get(file)!)[i % 1000];
  return { title, year: p.year[i], topic: p.topics[p.topic[i]].name, url: p.paperUrl.replace("{pmcid}", pmc) };
}
