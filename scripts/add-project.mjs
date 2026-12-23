// Makes a new station from one of the five ready-made instruments. Nothing outside its own folders changes.
//
//   npm run add-project -- tide-clock --kind dial --title "Tide clock" --line "It tells you when the tide turns."
//
//   --kind    well (a pipeline), towers (a comparison), arc (a detector or scanner), dial (a website or a video), bowl (a dataset)
//   --stages  how many steps the well has, 2 to 7
//   --paint   cobalt, plum, mint, brick or marigold
//   --after   the station it follows. Left out: the last project before the skills
//   --shape   a picture, SVG or GLB: the grains take its shape. Add --light when the drawing is light on a dark ground
//   --skills  "Python, FastAPI": they appear on the astrolabe by themselves
//   --link    the address of the live project or its code
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { options, root } from "./lib/serve.mjs";

const KINDS = ["well", "towers", "arc", "dial", "bowl"], PAINTS = ["cobalt", "plum", "mint", "brick", "marigold"];
const o = options({ kind: "", title: "", line: "", stages: "4", paint: "cobalt", after: "", shape: "", skills: "", link: "" }), [slug] = o._;
const stop = (why) => { console.error(why); process.exit(1); };
if (!/^[a-z][a-z0-9-]*$/.test(slug ?? "")) stop("Give the project a short name in small letters, such as tide-clock:\n  npm run add-project -- tide-clock --kind dial --title \"Tide clock\" --line \"One sentence.\"");
if (!KINDS.includes(o.kind)) stop(`--kind must be one of ${KINDS.join(", ")}`);
if (!PAINTS.includes(o.paint)) stop(`--paint must be one of ${PAINTS.join(", ")}`);
if (!o.title || !o.line) stop("--title and --line are needed: its name, and one sentence anyone understands");
if (o.shape && !existsSync(o.shape)) stop(`There is no file ${o.shape}`);
const src = `${root}/src/stations/${slug}`, words = `${root}/content/stations/${slug}`;
if (existsSync(src) || existsSync(words)) stop(`${slug} exists already`);

// Its hour of the night: the second half of the station before it, so no neighbour has to change.
const all = readdirSync(`${root}/src/stations`).filter((d) => existsSync(`${root}/src/stations/${d}/station.ts`)).map((d) => {
  const t = readFileSync(`${root}/src/stations/${d}/station.ts`, "utf8"), time = /\btime:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)/.exec(t);
  return { slug: d, order: Number(/\border:\s*([\d.]+)/.exec(t)[1]), time: [Number(time[1]), Number(time[2])] };
}).sort((a, b) => a.order - b.order);
const end = all.findIndex((s) => s.slug === "skills" || s.slug === "contact"), at = o.after ? all.findIndex((s) => s.slug === o.after) : (end < 0 ? all.length : end) - 1;
if (at < 0) stop(`There is no station called ${o.after}. There are: ${all.map((s) => s.slug).join(", ")}`);
const before = all[at], next = all[at + 1], until = next?.time[0] ?? before.time[1], round = (v) => Math.round(v * 1000) / 1000;
const time = [round((before.time[0] + until) / 2), round(until)], order = round(next ? (before.order + next.order) / 2 : before.order + 1);
const solid = time[1] > 0.72 && time[0] < 0.9, well = o.kind === "well", q = JSON.stringify, stages = well ? Math.min(7, Math.max(2, Number(o.stages))) : 0;
const skills = o.skills.split(",").map((s) => s.trim()).filter(Boolean);

const given = [well && `stages: ${stages}`, o.shape && "shape: true"].filter(Boolean).join(", ");
const files = {
  [`${src}/station.ts`]: `import type { Station } from "@/engine/contract";
import { plan } from "@/instruments/plans";

const station: Station = {
  slug: ${q(slug)},
  order: ${order},
  title: ${q(o.title)},
  oneLine: ${q(o.line)},
  time: [${time.join(", ")}],
  // The track, the notes and the camera of a ready-made instrument.
  ...plan(${q(o.kind)}${given ? `, { ${given} }` : ""}),
  formation: ${o.shape ? '"main"' : '"sky"'},
  skills: ${q(skills).replaceAll('","', '", "')},
  // Every number the words show: { text: "…", factId: "…" }, with its source in content/facts.json.
  claims: [],
  poster: ${q(`/posters/${slug}`)},
  posterAt: 0.55,
};
export default station;
`,
  [`${src}/Scene.tsx`]: `"use client";
import type { StationProps } from "@/engine/contract";
import { InstrumentScene } from "@/instruments/instruments";

export default function Scene(p: StationProps) {
  return <InstrumentScene {...p} kind=${q(o.kind)} paint=${q(o.paint)}${well ? ` stages={${stages}}` : ""} />;
}
`,
  [`${src}/Words.tsx`]: `import How from "@content/stations/${slug}/how.mdx";
import Proof from "@content/stations/${slug}/proof.mdx";
import What from "@content/stations/${slug}/what.mdx";
import { ProjectWords } from "@/instruments/ProjectWords";

export default function Words() {
  return <ProjectWords slug=${q(slug)} kind=${q(o.kind)}${well ? ` stages={${stages}}` : ""} what={<What />} how={<How />} proof={<Proof />}${solid ? " solid" : ""} />;
}
`,
  [`${words}/what.mdx`]: `## ${o.title}\n\n${o.line}\n`,
  [`${words}/how.mdx`]: "WRITE THIS: two or three short sentences. How it works, and why it was made that way.\n",
  [`${words}/proof.mdx`]: `WRITE THIS: what shows that it works, every number as a Fact with its source. If there is no evidence yet, say what it is and stop there.\n${o.link ? `\n[Open ${o.title}](${o.link})\n` : ""}`,
  [`${words}/read.mdx`]: `export const order = ${order}\n\n## ${o.title}\n\n${o.line}\n\nWRITE THIS: the same story for the plain page, in one or two paragraphs.\n${o.link ? `\n[Open ${o.title}](${o.link})\n` : ""}`,
};
if (o.shape) files[`${src}/formation.mjs`] = `// The grains take the shape traced from ${o.shape.split(/[\\/]/).pop()}.
import { readFileSync } from "node:fs";
import { shapeInSky } from "../../instruments/shape.mjs";

const shape = JSON.parse(readFileSync(new URL("./shape.json", import.meta.url), "utf8"));
export default (tools) => ({ main: shapeInSky(shape, tools) });
`;
mkdirSync(src, { recursive: true });
mkdirSync(words, { recursive: true });
for (const [file, text] of Object.entries(files)) writeFileSync(file, text);
if (o.shape) {
  const r = spawnSync(process.execPath, [`${root}/scripts/trace.mjs`, o.shape, `${src}/shape.json`, ...(o.light ? ["--light"] : [])], { encoding: "utf8" });
  if (r.status) stop(`The shape could not be traced:\n${r.stderr || r.stdout}`);
}
for (const s of ["stations", "bake"]) spawnSync(process.execPath, [`${root}/scripts/${s}.mjs`], { stdio: "inherit" });
console.log(`
${o.title} stands between ${before.slug} and ${next?.slug ?? "the end"}, from ${time[0]} to ${time[1]} of the night.
Now write the four texts in content/stations/${slug} (check:claims fails while "WRITE THIS" is in them), then:
  npm run build
  npm run posters -- ${slug}
  npm run check:claims
  npm run check:site
  npm run shoot -- --at ${slug}:0.3,${slug}:0.57,${slug}:0.8 --size laptop,phone --name ${slug}`);
