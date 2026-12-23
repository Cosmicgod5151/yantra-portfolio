"use client";
// The control: two real radio groups, one for each tower, in the same order from left to right.
import { useId } from "react";
import { useSignal } from "@/engine/signal";
import { FIRST, verdictOf, type Say, type Verdict } from "./plan";
import { say, says } from "./sort";

const STUDIES = ["The first study says", "The second study says"], ANSWERS: { id: Say; name: string }[] = [{ id: "helps", name: "it helps" }, { id: "doesnt", name: "it doesn’t help" }, { id: "else", name: "about something else" }];
const MEANS: Record<Verdict, [string, string]> = {
  agree: ["They agree.", "Both found the same."],
  disagree: ["They disagree.", "One says it helps, the other says it doesn’t."],
  unrelated: ["They are unrelated.", "They aren’t about the same thing."],
};

/** Each answer shows where its tower's pointer will turn: up, down, or away from the other tower. */
const TURN: Record<Say, number> = { helps: 0, else: 90, doesnt: 180 };
const Arrow = ({ turn }: { turn: number }) => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10.6" /><path d="M0-6.8 5.4-.4H1.9V6.4H-1.9V-.4H-5.4Z" transform={`rotate(${turn})`} /></svg>
);

export function Choice() {
  const now = useSignal(says, FIRST), id = useId(), [verdict, why] = MEANS[verdictOf(now)];
  return (
    <>
      <div className="twins-studies">
        {STUDIES.map((name, i) => (
          <fieldset key={name}>
            <legend>{name}</legend>
            {ANSWERS.map((a) => (
              <label key={a.id}>
                <input type="radio" name={`${id}${i}`} value={a.id} checked={now[i] === a.id} onChange={() => say(i as 0 | 1, a.id)} />
                <Arrow turn={TURN[a.id] * (i ? 1 : -1)} />{a.name}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <p className="twins-verdict" aria-live="polite"><b>{verdict}</b> <span>{why}</span></p>
    </>
  );
}
