// The hundred damaged places on our aircraft, and where false alarms go off. They are ours, not the model's: an illustration.
// Run this file after changing the aircraft's shape or place:  node src/stations/aircraft/spots.mjs
//
// The blade of light goes from the tail to the nose as the score rises. So the places are found in that order, and
// each stands where the blade already is in every round whose real recall is high enough to count it.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { randomFrom, skin, spread } from "./lay.mjs";
import { ARC, FLIGHT, SCREEN, angle, eyeOf } from "./plan.mjs";

const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const { rounds, classes } = JSON.parse(readFileSync(here("../../../public/data/aircraft.json"), "utf8"));
const random = randomFrom(42), RADIUS = 0.95;
/** Where the blade stands at a score, in station units. */
const blade = (score) => ARC.x + Math.sin((angle(score) * Math.PI) / 180) * (ARC.inner - RADIUS);

const found = rounds.map((r) => Math.round(r.recall * 100)), wrong = rounds.map((r, i) => Math.round((found[i] * (1 - r.precision)) / r.precision));
const most = Math.max(...found), alarms = Math.max(...wrong);

const seen = skin({ flight: FLIGHT, camera: { eye: eyeOf("wide"), ...SCREEN } }).filter((s) => s.edge > 0.55 && ["body", "wing", "tail", "fin", "engine"].includes(s.part.kind));
const places = spread(seen, 100 + alarms, { from: 3 });
// The first hundred and the rest are both spread evenly. Damage first, false alarms after.
const damage = places.slice(0, 100).sort((a, b) => a.p[0] - b.p[0]), false_ = places.slice(100);

/** How many must have been found by the time the blade is at x. */
const due = (x) => { const n = Math.max(0, ...rounds.map((r, i) => (blade(r.map50) <= x ? found[i] : 0))), first = blade(rounds[0].map50), start = damage[0].p[0]; return x < first ? (found[0] * (x - start + 0.8)) / (first - start) : n; };
let n = 0;
for (const [i, d] of damage.entries()) { const next = damage[i + 1]; d.found = n < most && n < due(next ? next.p[0] : Infinity) + 0.5 ? ++n : 0; }

// The kinds of damage come in the shares of the real training examples.
const all = classes.reduce((s, c) => s + c.trainingExamples, 0), kinds = classes.flatMap((c) => Array(Math.round((c.trainingExamples / all) * 100)).fill(c.name));
const deck = kinds.map((k) => [random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// Scratches are what it misses most, so the only one stays unfound.
const lone = deck.indexOf("scratch"), missed = damage.findIndex((d, i) => !d.found && i > 40);
[deck[lone], deck[missed]] = [deck[missed], deck[lone]];

const r2 = (v) => Math.round(v * 100) / 100, SIZE = { crack: [1.5, 1.25], dent: [1.25, 1.2], "missing rivet head": [1, 1], "paint off": [1.4, 1.3], scratch: [1.7, 1.3] };
const one = (s, kind) => { const [w, h] = SIZE[kind], k = 0.92 + random() * 0.22, flip = kind === "crack" && random() < 0.5; return { at: s.p.map(r2), size: [r2((flip ? h : w) * k), r2((flip ? w : h) * k)] }; };
const out = {
  about: "Written by spots.mjs. An illustration: the places are ours, only their shares follow the real numbers.",
  damage: damage.map((d, i) => ({ ...one(d, deck[i]), kind: deck[i], turn: r2(random() * 6.28), found: d.found })),
  alarms: false_.map((s) => one(s, random() < 0.5 ? "crack" : "dent")),
};
writeFileSync(here("spots.json"), JSON.stringify(out).replace(/\},\{/g, "},\n{"));
const late = rounds.map((r, i) => out.damage.filter((d) => d.found && d.found <= found[i] && d.at[0] > blade(r.map50) + 0.6).length);
console.log(`${out.damage.length} places, ${n} can be found, ${alarms} false alarms; boxes ahead of the blade in the worst round: ${Math.max(...late)}; kinds: ${[...new Set(deck)].map((k) => k + " " + deck.filter((d) => d === k).length).join(", ")}`);
