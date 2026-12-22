import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { NARROW, WIDE, fitTitle, inkWidth } from "../src/app/read/title.ts";

const root = new URL("../", import.meta.url), read = (f: string) => readFileSync(new URL(f, root), "utf8");
const words = ["opening", "indence", "contradiction", "aircraft", "drowsiness", "arteniq", "skills", "contact"].map((slug) => `content/stations/${slug}/read.mdx`);

test("the lines of a title end together", () => {
  const titles = [...words, "content/read/certificates.mdx", "content/read/education.mdx"].flatMap((f) => [...read(f).matchAll(/^## (.+)$/gm)].map((m) => m[1]));
  assert.ok(titles.length >= 9);
  for (const t of [...titles, "Cold chain monitor", "A dashboard for the canteen"]) {
    const { em, lines } = fitTitle(t);
    assert.equal(lines.map((l) => l.text).join(" "), t, "no word is lost");
    for (const l of lines) {
      assert.ok(l.cut >= NARROW && l.cut <= WIDE);
      if (lines.length > 1) assert.ok(Math.abs(inkWidth(l.text, l.cut) + l.space * (l.text.length - 1) - em) < em * 0.004, `"${l.text}" is as wide as its neighbours`);
    }
  }
});

test("his name fills the column with one type size, from the narrowest cut to the widest", () => {
  const { lines } = fitTitle("Ashirwad Pratap Singh", 3.1, ["Ashirwad", "Pratap", "Singh"]);
  assert.equal(lines[0].cut, NARROW);
  assert.equal(lines[2].cut, WIDE);
});

test("every station has its words for the plain page", () => {
  for (const f of words) assert.ok(existsSync(new URL(f, root)), `${f} is missing`);
  for (const slug of readdirSync(new URL("content/stations", root))) {
    const f = `content/stations/${slug}/read.mdx`;
    if (["opening", "skills", "contact"].includes(slug) || !existsSync(new URL(f, root))) continue;
    assert.match(read(f), /^export const order = \d+$/m, `${f} needs a line "export const order = 7"`);
    assert.match(read(f), /^## .+$/m, `${f} needs a title`);
  }
});

test("what must always be said about Indence is said", () => {
  const always = "Research prototype. Not a medical device and not clinically validated.";
  assert.ok(read("content/stations/indence/read.mdx").includes(`Designed and built by Ashirwad Pratap Singh. ${always}`));
  assert.ok(read("content/read/resume.mdx").includes(always));
});
