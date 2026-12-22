# Data behind the visuals

Everything here is exported from Ashirwad's own projects by the scripts in `/scripts`. Nothing is invented. Change the scripts, not these files.

| File | What it holds |
|---|---|
| `papers.json` | Description of the star map: how many papers, the topics, and how to read `papers.bin` |
| `papers.bin` | One entry per paper: 3D position, 2D sky position, year, topic, study type |
| `titles/00.json` … `17.json` | `[title, PMC id]` for 1,000 papers each. Load one only when someone points at a star |
| `indence-runs.json` | One recorded Indence run with its 50 candidates and 3 checked claims, plus 3 refused questions |
| `indence-ranks.json` | Where the right paper landed for each of 119 test questions, by search method |
| `indence-claims.json` | 119 test claims with the truth, the checker's verdict and its confidence |
| `indence-safety.json` | 40 safety questions put to three systems |
| `aircraft.json` | 50 real training rounds, targets, examples per defect, confusion table |
| `drowsiness.json` | What the drowsiness notebook really shows |

## Reading `papers.bin`

`papers.json` → `layout` gives the byte offset, type and values per paper for each block. All numbers are little-endian. Divide positions by `scale` to get −1 to 1.

```ts
const meta = await (await fetch("/data/papers.json")).json();
const buf = await (await fetch("/data/papers.bin")).arrayBuffer();
const cloud = new Int16Array(buf, meta.layout.cloud.offset, meta.count * 3); // 3D: x, y, z
const sky = new Int16Array(buf, meta.layout.sky.offset, meta.count * 2);     // flat star chart: x, y
const topic = new Uint8Array(buf, meta.layout.topic.offset, meta.count);     // index into meta.topics
```

## Grain order is a promise

Grain `i` is the same paper in every file and every formation. `grain` in the Indence files is that index. The order is shuffled with a fixed seed, so the first few thousand grains are a fair sample of all of them. Phones can draw just those.

Position comes from each paper's own passage vectors, weighted to the introduction and conclusion, so papers about similar things sit together. Topics come from words in the title and index terms. They are a guide for colour, not a medical classification.
