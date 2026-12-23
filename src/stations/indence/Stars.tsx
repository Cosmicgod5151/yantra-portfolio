"use client";
// The seven stars in the water. Each is a real button: press it to read the paper's title and open it.
import { useEffect, useState } from "react";
import { touch } from "@/audio";
import { useSignal } from "@/engine/signal";
import { Hotspot } from "@/ui/Hotspot";
import runs from "../../../public/data/indence-runs.json";
import { PLAN } from "./plan.mjs";
import { question, type Question } from "./state";
import { BEATS } from "./station";
import { sevenAt } from "./seven";

const chosen = runs.answered.candidates.filter((c) => c.chosen), wide = sevenAt(PLAN.wide), tall = sevenAt(PLAN.tall);
const spots = chosen.map((_, i) => ({ wide: wide[i], tall: tall[i] })), SIZE: [number, number] = [2.6, 2], during: [number, number] = [BEATS.water[0], BEATS.water[1] + 0.01];
const KIND: Record<string, string> = { rct: "Randomised trial", meta_analysis: "Meta-analysis", systematic_review: "Systematic review", guideline: "Guideline" };

export function Stars() {
  const q = useSignal(question, "answered" as Question), [open, set] = useState(-1), c = chosen[open];
  useEffect(() => { if (q !== "answered") set(-1); }, [q]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") set(-1); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  if (q !== "answered") return null;
  return (
    <div role="group" aria-label="The seven papers behind the answer" data-real="public/data/indence-runs.json" className="stars">
      {chosen.map((p, i) => (
        <Hotspot key={p.grain} station="indence" at={spots[i]} size={SIZE} during={during} label={`Paper: ${p.title.trim()}`} className={`star${i === open ? " open" : ""}`} onPress={() => { set(i === open ? -1 : i); touch({ voice: "glass", step: 7 + i, force: 0.4 }); }} />
      ))}
      {c && (
        <div className="star-paper" role="status">
          <p className="quote">{c.title.trim()}</p>
          <p>{KIND[c.study]}, {c.year}. Passage {c.fusedRank} of the search. <a href={`https://pmc.ncbi.nlm.nih.gov/articles/${c.pmcid}/`} target="_blank" rel="noreferrer">Open the paper</a></p>
        </div>
      )}
    </div>
  );
}
