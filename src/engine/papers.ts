// The 17,530 papers behind the grains. Grain i is always the same paper.
import { randomFrom } from "./math";
import { signal } from "./signal";

export interface Papers {
  count: number;
  /** Star chart: a disc of radius 1 around the pole. Papers about similar things are neighbours. */
  star: Float32Array;
  /** How bright each star is, 0 to 255. The brightest are the clinical guidelines; the rest vary a little by chance. */
  bright: Uint8Array;
  topic: Uint8Array;
  /** Which of the five pigments: 0 to 4. */
  family: Uint8Array;
  year: Uint16Array;
  topics: { id: string; name: string; count: number }[];
  paperUrl: string;
}
interface Meta { count: number; scale: number; layout: Record<"cloud" | "sky" | "year" | "topic" | "study", { offset: number }>; topics: Papers["topics"]; studyTypes: string[]; paperUrl: string }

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
    const study = new Uint8Array(buf, meta.layout.study.offset, n), guideline = meta.studyTypes.indexOf("guideline");
    // The chart is crowded in the middle. Even it out from the centre, so the sky has no bare edge.
    const star = new Float32Array(n * 2), far = Float32Array.from({ length: n }, (_, i) => Math.hypot(sky[i * 2], sky[i * 2 + 1]) || 1);
    Uint32Array.from(far.keys()).sort((i, j) => far[i] - far[j]).forEach((i, k) => {
      const r = Math.sqrt((k + 0.5) / n) / far[i];
      star[i * 2] = sky[i * 2] * r;
      star[i * 2 + 1] = sky[i * 2 + 1] * r;
    });
    const random = randomFrom(11);
    const all: Papers = {
      count: n, star, topic, bright: Uint8Array.from(study, (t) => { const r = random(); return t === guideline ? 205 + r * 50 : 165 * r ** 2.4; }), family: Uint8Array.from(topic, (t) => FAMILY[meta.topics[t].id]),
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
