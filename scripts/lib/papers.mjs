// Reads public/data/papers.bin the same way everywhere. Grain i is always the same paper.
import { readFileSync } from "node:fs";

/** Topics grouped into the five pigment families, chosen so no family is tiny. */
export const FAMILY = { other: 0, bowel: 1, stomach: 1, liver: 1, pancreas: 1, breast: 2, gynae: 2, lung: 3, headneck: 3, brain: 3, skin: 3, blood: 4, prostate: 4, urinary: 4 };

export function readPapers(root) {
  const meta = JSON.parse(readFileSync(root + "/public/data/papers.json", "utf8"));
  const file = readFileSync(root + "/public/data/papers.bin");
  const buf = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const n = meta.count, at = meta.layout;
  const cloud = Float32Array.from(new Int16Array(buf, at.cloud.offset, n * 3), (v) => v / meta.scale);
  const sky = Float32Array.from(new Int16Array(buf, at.sky.offset, n * 2), (v) => v / meta.scale);
  const topic = new Uint8Array(buf, at.topic.offset, n);
  return {
    count: n, meta, cloud, sky, topic,
    year: new Uint16Array(buf, at.year.offset, n),
    study: new Uint8Array(buf, at.study.offset, n),
    family: Uint8Array.from(topic, (t) => FAMILY[meta.topics[t].id]),
  };
}
