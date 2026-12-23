"use client";
// The sounds that depend on the question: a slot that fills, a lamp that comes on, a claim that balances.
// They play when the marble passes the moment, going down. A refusal stops the music for one bar.
import { useMemo } from "react";
import { clip, hush, soundOn, touch } from "@/audio";
import type { Layout } from "@/engine/contract";
import { world } from "@/engine/world";
import runs from "../../../public/data/indence-runs.json";
import { WORDS } from "./Slots";
import { STOP, passes, question, story } from "./state";
import { MARKS } from "./track";
import { along, second, useWell } from "./use";

const BAR = 2.4;
/** Silence for one bar, once the sound that caused it has been heard. */
const silence = (after: number) => setTimeout(() => hush(BAR), after);
interface Cue { at: number; when?: () => boolean; play: () => void }
const asked = (q: string) => () => question.value === q;

function cues(layout: Layout): Cue[] {
  const m = MARKS[layout], s = second(layout), list: Cue[] = [];
  const add = (at: number, play: () => void, when?: () => boolean) => list.push({ at, play, when });
  add(m.pick, () => touch({ voice: "wood", step: 2, force: 0.4 }));
  // 1. The door goes up on its chains; for a patient's details it comes down.
  add(m.in1 + 0.35 * s, () => clip("latch", 0.16, 0.7));
  add(m.door + 0.78 * s, () => { clip("gate", 0.42); silence(520); }, asked("patient"));
  // 2. Each word lands in its slot.
  for (let i = 0; i < 4; i++) add(m["slot" + (i + 1)] + 0.72 * s, () => touch({ voice: "wood", step: i * 2, force: 0.45 }), () => WORDS[question.value][i] !== null);
  add(m.wait2 + 0.4 * s, () => { touch({ voice: "wood", step: -5, force: 0.4 }); silence(380); }, asked("paneer"));
  // 3. Two searches, two voices of one chord.
  add(m.lampA, () => touch({ voice: "brass", note: "D4", force: 0.42 }), () => STOP[question.value] >= 3);
  add(m.lampB, () => touch({ voice: "brass", note: "A4", force: 0.42 }), () => STOP[question.value] >= 3);
  add(m.lampB + 0.9 * s, () => { touch({ voice: "wood", step: -5, force: 0.4 }); silence(380); }, asked("zorvatinib"));
  // 4. The shelf is bumped, the wrong ones fall, the chosen ones ring.
  add(m.bump, () => clip("thud", 0.3), () => passes(3) && story.value !== 4);
  for (let i = 0; i < 5; i++) add(m.bump + (0.42 + i * 0.2) * s, () => clip("knock", 0.12, 0.75 + (i % 3) * 0.14), () => passes(3) && story.value !== 4);
  const chosen = runs.answered.candidates.map((c, i) => ({ c, col: i % 10 })).filter(({ c }) => c.chosen).map(({ col }) => col).sort((a, b) => b - a);
  chosen.forEach((col, k) => add(m.readA + (m.readB - m.readA) * (1 - col / 10) + k * 0.05 * s, () => touch({ voice: "glass", step: k, force: 0.28 }), () => passes(3) && story.value !== 4));
  // 6. The chisel. 7. A claim that is supported comes home to D.
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) add(m["carve" + i] + k * 0.24 * s, () => clip("tick", 0.1, 0.8 + k * 0.1), () => passes(6));
  for (let i = 1; i <= 3; i++) add(m["weigh" + i], () => { touch({ voice: "stone", note: ["D4", "A4", "D5"][i - 1], force: 0.45 }); if (i === 3) touch({ voice: "bowl", note: "D3", force: 0.4 }); }, () => passes(7));
  // The water lights up, star by star.
  add(m.in8 + 0.1 * s, () => { clip("drop", 0.3); touch({ voice: "bowl", note: "D3", force: 0.45 }); }, () => passes(7));
  for (let i = 0; i < 7; i++) add(m.in8 + (0.35 + i * 0.12) * s, () => touch({ voice: "glass", step: 5 + (i % 5), force: 0.2 }), () => passes(7));
  return list.sort((a, b) => a.at - b.at);
}

export function Cues({ layout }: { layout: Layout }) {
  const list = useMemo(() => cues(layout), [layout]), was = useMemo(() => ({ u: -1 }), []);
  useWell(layout, () => {
    const u = along(), last = was.u;
    was.u = u;
    // Only while the marble really rolls down through a moment. A jump, a still picture or silence plays nothing.
    if (!soundOn.value || world.still || world.reduced || last < 0 || u <= last || u - last > 0.03) return;
    for (const c of list) if (c.at > last && c.at <= u && (c.when?.() ?? true)) c.play();
  });
  return null;
}
