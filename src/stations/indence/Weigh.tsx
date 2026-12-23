"use client";
// Level 7, hands on: put a test claim on the scales and see what the checker said, and how sure it was.
import { touch } from "@/audio";
import { useSignal } from "@/engine/signal";
import claims from "../../../public/data/indence-claims.json";
import { dropped, weighed } from "./state";

const rows = claims.rows;
/** Which study each claim is about: the claims stand in the file study by study, the true one first. */
export const studyOf = (() => { let k = -1; return rows.map((r) => (r.kind === "supported" ? ++k : k)); })();
const missed = (r: (typeof rows)[number]) => r.truth !== r.verdict;
const KINDS: { name: string; has: (r: (typeof rows)[number]) => boolean }[] = [
  { name: "A true one", has: (r) => r.kind === "supported" },
  { name: "A changed number", has: (r) => r.kind === "number_changed" },
  { name: "Swapped digits", has: (r) => r.kind === "digits_swapped" },
  { name: "Flipped meaning", has: (r) => r.kind === "significance_flip" },
  { name: "Never reported", has: (r) => r.kind === "unreported" && !missed(r) },
  { name: "One it got wrong", has: missed },
];
const VERDICT: Record<string, string> = { supported: "Supported", contradicted: "Contradicted", "not established": "Not established" };

/** Puts the next claim of a kind on the scales: about the same study if it has one, or the next study. */
function weigh(kind: number) {
  const list = rows.map((r, i) => (KINDS[kind].has(r) ? i : -1)).filter((i) => i >= 0), now = weighed.value ?? -1;
  const row = list.find((i) => i > now) ?? list[0];
  dropped.now();
  weighed.set(row);
  // Agreement comes home to D. A contradiction is E flat against it.
  const { verdict } = rows[row];
  setTimeout(() => {
    if (verdict === "supported") { touch({ voice: "bowl", note: "D4", force: 0.5 }); touch({ voice: "stone", note: "D5", force: 0.35 }); }
    else if (verdict === "contradicted") { touch({ voice: "bowl", note: "D4", force: 0.35 }); touch({ voice: "stone", note: "Eb4", force: 0.4 }); }
    else touch({ voice: "wood", note: "A3", force: 0.35 });
  }, 280);
}

export function Weigh() {
  const at = useSignal(weighed, null), row = at === null ? null : rows[at], study = at === null ? null : claims.passages[studyOf[at]];
  return (
    <div className="weigh">
      <div role="group" aria-label="Put a test claim on the scales" className="weigh-kinds">
        {KINDS.map((k, i) => <button key={k.name} type="button" className="chip" aria-pressed={!!row && k.has(row)} onClick={() => weigh(i)}>{k.name}</button>)}
      </div>
      <div className="weigh-says" role="status" data-real="public/data/indence-claims.json">
        {row && study && (
          <>
            <p>The study found a hazard ratio of {study.est.toFixed(2)}, range {study.lo.toFixed(2)} to {study.hi.toFixed(2)}.</p>
            <p>The claim says: “{row.claim.replace("The study reported a", "A").replace("the study reported a", "a")}”</p>
            <p><strong>{VERDICT[row.verdict]}</strong>, {(row.confidence * 100).toFixed(1)}% sure. {missed(row) ? `Wrong: the right verdict was “${row.truth}”.` : "Right."}</p>
          </>
        )}
      </div>
    </div>
  );
}
