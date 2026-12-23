"use client";
// The visitor picks one of four recorded questions, and can come back and pick another at any time.
import { useSignal } from "@/engine/signal";
import { world } from "@/engine/world";
import { touch } from "@/audio";
import { QUESTIONS, STOP, pick, question, type Question } from "./state";
import runs from "../../../public/data/indence-runs.json";

const by = (gate: string) => runs.refused.find((r) => r.gate === gate)!;
export const ASKED: Record<Question, string> = { answered: runs.answered.question, zorvatinib: by("unknown_entity").question, patient: by("phi").question, paneer: by("out_of_scope").question };
const REASON: Record<Exclude<Question, "answered">, string> = { zorvatinib: by("unknown_entity").reason, patient: by("phi").reason, paneer: by("out_of_scope").reason };
const REAL = "public/data/indence-runs.json";

/** The same news for people who don't see the marble stop. */
const TOLD: Record<Question, string> = {
  answered: "This question goes all the way down and is answered.",
  patient: "This question is stopped at Level 1, the privacy gate.",
  paneer: "This question is stopped at Level 2: it is not about cancer treatment.",
  zorvatinib: "This question is stopped at Level 3: no study mentions this drug.",
};

export function Choice() {
  const now = useSignal(question, "answered" as Question);
  return (
    <fieldset className="choice" data-real={REAL}>
      <legend>Pick a question, then scroll to follow it down.</legend>
      {QUESTIONS.map((q, i) => (
        <label key={q}>
          <input type="radio" name="indence-question" value={q} checked={q === now} onChange={() => { pick(q); touch({ voice: "wood", step: i, force: 0.5 }); }} />
          <span>{ASKED[q]}</span>
        </label>
      ))}
      <p role="status" className="unseen">{TOLD[now]}</p>
    </fieldset>
  );
}

/** Back up to the rim, with the keyboard's focus on the questions. */
function again(where: number) {
  world.glide?.(where, 2.2);
  setTimeout(() => document.querySelector<HTMLInputElement>('input[name="indence-question"]:checked')?.focus({ preventScroll: true }), world.reduced ? 60 : 2300);
}
/** On from the first words: the marble goes down to the questions. */
export const Onward = ({ rim }: { rim: number }) => <button type="button" className="block-button onward" onClick={() => again(rim)}>Pick a question</button>;
export const Again = ({ rim }: { rim: number }) => <button type="button" className="block-button" onClick={() => again(rim)}>Try another question</button>;

/** What the other two systems did with the same question. */
const OTHERS: Record<Exclude<Question, "answered">, string> = {
  patient: "Nothing left the computer.",
  paneer: "No AI was asked, and nothing left the computer.",
  zorvatinib: "The drug is made up. Asked the same question, the AI model alone answered it anyway.",
};

/**
 * The evidence of level k. If the question was stopped here, the reason stands in its place, in Indence's
 * own words; if it never got this far, one line says so. The words above keep explaining the level.
 */
export function Proof({ k, rim, end, children }: { k: number; rim: number; end: number; children: React.ReactNode }) {
  const q = useSignal(question, "answered" as Question), stop = STOP[q];
  return (
    <>
      <div className="proof" hidden={stop <= k}>{children}</div>
      {q !== "answered" && stop === k && (
        <div className="refusal" data-real={REAL}>
          <p><strong>Stopped here.</strong> Indence says: “{REASON[q]}” {OTHERS[q]}</p>
          <Again rim={rim} />
        </div>
      )}
      {stop < k && <div className="unasked">
        <p>Your question was stopped at Level {stop}. It never came down here, so nothing moves.</p>
        <p><button type="button" className="text-button" onClick={() => world.glide?.(end, 2.4)}>See how it ends</button> <button type="button" className="text-button" onClick={() => again(rim)}>Try another question</button></p>
      </div>}
    </>
  );
}

/** At the water: an answer, or none. */
export function Reached({ rim, children }: { rim: number; children: React.ReactNode }) {
  const q = useSignal(question, "answered" as Question);
  return (
    <>
      <div hidden={q !== "answered"}>{children}</div>
      {q !== "answered" && (
        <div className="refusal">
          <h3>The water stays dark.</h3>
          <p>This question was stopped at Level {STOP[q]}, so there is no answer. For Indence that is a good result: no answer is better than one nobody can check.</p>
          <Again rim={rim} />
        </div>
      )}
    </>
  );
}
