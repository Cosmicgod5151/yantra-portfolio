// No source, no number. Fails on an unknown fact, or on a digit typed straight into the words.
//
// 1. The words themselves: content/**/*.mdx and the plain texts in each station.ts
// 2. The finished pages, if the site is built: every digit a visitor can read must sit in a <Fact>,
//    in something marked data-real="public/data/..." (drawn from real data), or match the allowed list.
// 3. Things that must never be published.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { factText } from "./lib/facts.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (f) => readFileSync(root + f, "utf8");
const facts = JSON.parse(read("content/facts.json")).facts, known = new Map(facts.map((f) => [f.id, f]));
const wrong = [];
let used = new Set(), texts = 0;

/** Names, versions, dates and level numbers. Everything else needs a fact. */
export const ALLOWED = [
  /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+20\d\d\b/g, /\b20[12]\d\b(?!\s*(?:papers|passages|tests|questions))/g,
  /\bLevel [1-7]\b/g, /\bLevels [1-7] (?:to|and) [1-7]\b/g,
  /\b(?:HER2|ERBB2)\b/g, /\bDESTINY-Breast0\d\b/g, /\bBGE-M3\b/gi, /\bbge-reranker-v2-m3\b/gi, /\bbge-m3\b/gi, /\bYOLOv?\d+\w?\b/g, /\bGemini(?: [\d.]+)? (?:Flash|Pro|Decision 1)\b/g, /\bDecision 1\b/g,
  /\bmAP@50(?:-95)?\b/g, /\brecall@10\b/g, /\bCSET431\b/g, /\bCC BY 4\.0\b/g, /\bInnovation Hangar v2\b/g, /\bNext\.js 1\d\b/g, /\bThree\.js\b/g, /\bWebGL ?2\b/g, /\bGPT-\d\b/g, /\b3D\b/g, /\b2D\b/g, /\bF1\b/g, /\bTop 10\b/g,
  /\bINR|24\/7\b/g, /\bPart [1-9]\b/g,
  /\bSparse terms: 0/g, // the line from Indence's own log that gave the half search away
];
const leftOver = (t) => { for (const a of ALLOWED) t = t.replace(a, " "); return t.match(/\S*\d\S*/g) ?? []; };

function walk(dir, end) {
  if (!existsSync(root + dir)) return [];
  return readdirSync(root + dir, { recursive: true }).map((f) => `${dir}/${String(f).replaceAll("\\", "/")}`).filter((f) => end.test(f) && !f.includes("/generated/"));
}
const useFact = (id, where) => { used.add(id); if (!known.has(id)) wrong.push(`${where}: unknown fact "${id}"`); };

// Every fact must contain its own number and have a source.
for (const f of facts) {
  if (!f.source?.file) wrong.push(`content/facts.json: "${f.id}" has no source`);
  try { factText(f); } catch (e) { wrong.push(`content/facts.json: ${e.message}`); }
}

// 1. The words
for (const file of walk("content", /\.mdx$/)) {
  texts++;
  const src = read(file);
  for (const [, id] of src.matchAll(/<Fact\b[^>]*\bid=["{]+([^"}]+)/g)) useFact(id, file);
  if (src.includes("WRITE THIS")) wrong.push(`${file}: the words aren't written yet`);
  src.split("\n").forEach((line, i) => {
    if (/^\s*(?:import|export)\b/.test(line)) return;
    const words = line.replace(/<Fact\b[^>]*\/>/g, " ").replace(/<[^>]*>/g, " ").replace(/\]\([^)]*\)/g, "]").replace(/\{[^}]*\}/g, " ");
    for (const w of leftOver(words)) wrong.push(`${file}:${i + 1}: the number "${w}" is typed in. Use <Fact id="..." />`);
  });
}
for (const file of walk("src/stations", /station\.ts$/)) {
  const src = read(file);
  for (const [, id] of src.matchAll(/factId:\s*["'`]([^"'`]+)/g)) useFact(id, file);
  for (const [, key, , text] of src.matchAll(/\b(title|oneLine|text):\s*(["'`])((?:\\.|(?!\2).)*)\2/g)) {
    texts++;
    for (const w of leftOver(text)) wrong.push(`${file}: "${w}" is typed into ${key}. Use a fact`);
  }
}
for (const file of walk("src", /\.tsx$/)) for (const [, id] of read(file).matchAll(/<Fact\b[^>]*\bid="([^"]+)"/g)) useFact(id, file);

// Facts that come from public/data must still match it.
const data = (f) => JSON.parse(read("public/data/" + f));
const same = (id, value) => { const f = known.get(id); if (f && Math.abs(f.value - value) > 1e-9) wrong.push(`${id} says ${f.value}, but public/data says ${value}`); };
const p = data("papers.json"), r = data("indence-runs.json").answered, a = data("aircraft.json"), d = data("drowsiness.json").models.at(-1);
same("indence.papers.findable", p.count); same("indence.passages", p.passages); same("indence.papers.stored", p.storedPapers);
same("indence.run.fused", r.candidates.length); same("indence.run.rightPatients", r.candidates.filter((c) => c.rightPatients).length); same("indence.run.chosen", r.candidates.filter((c) => c.chosen).length);
const last = (v) => v ?? Infinity, ranks = data("indence-ranks.json").rows;
same("indence.ranks.better", ranks.filter((x) => last(x[6]) < last(x[5])).length); same("indence.ranks.worse", ranks.filter((x) => last(x[6]) > last(x[5])).length); same("aircraft.target.map50", a.targets.map50);
same("aircraft.rounds", a.rounds.length); same("aircraft.bestRound", a.best.round); same("aircraft.map50", a.best.map50); same("aircraft.biggerModel.map50", a.biggerModel.best.map50);
same("drowsiness.tested", d.tested); same("drowsiness.awakeFound", d.awakeRight); same("drowsiness.accuracy", d.accuracy); same("drowsiness.balancedAccuracy", d.balancedAccuracy);

// 2. The finished pages
let pages = 0;
for (const file of walk(".next/server/app", /\.html$/)) {
  if (/_not-found|_global-error|500|404/.test(file)) continue;
  pages++;
  let html = read(file).replace(/<head[\s\S]*?<\/head>/, " ").replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, " ").replace(/<!--[\s\S]*?-->/g, "");
  // Cut out the parts that carry their own source: facts, their source cards, and drawings of real data.
  const tag = /<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi, empty = /^(?:img|br|hr|input|source|link|meta|wbr|path|circle|area|col)$/i;
  let text = "", at = 0, skip = 0, m;
  const stack = [];
  while ((m = tag.exec(html))) {
    if (!skip) text += html.slice(at, m.index) + " ";
    at = tag.lastIndex;
    const [, close, name, attrs] = m;
    if (close) { const top = stack.pop(); if (top?.skip) skip--; continue; }
    const own = /\bdata-(?:fact|source|real)=/.test(attrs);
    if (!skip && !own) for (const [, , v] of attrs.matchAll(/\b(aria-label|alt|title|placeholder)="([^"]*)"/g)) text += ` ${v} `;
    if (empty.test(name) || attrs.endsWith("/")) continue;
    stack.push({ name, skip: own });
    if (own) skip++;
  }
  text = text.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&[a-z#0-9]+;/gi, " ");
  for (const w of new Set(leftOver(text))) wrong.push(`${file.replace(".next/server/app/", "built page ")}: "${w}" is shown without a source`);
  if (/\+91|\b[6-9]\d{9}\b|\btel:/.test(html)) wrong.push(`${file}: looks like a phone number`);
}

// 3. Never publish
const banned = [[/\+91[\s-]?\d{5}/, "a phone number"], [/\btel:/, "a phone link"]];
for (const file of [...walk("content", /\.(mdx|json)$/), ...walk("src", /\.tsx?$/)]) for (const [re, what] of banned) if (re.test(read(file))) wrong.push(`${file}: contains ${what}`);

if (wrong.length) { console.error(`check:claims failed\n  ${[...new Set(wrong)].join("\n  ")}`); process.exit(1); }
console.log(`check:claims passed: ${facts.length} facts with sources, ${used.size} used, ${texts} texts and ${pages} built pages without a loose number`);
