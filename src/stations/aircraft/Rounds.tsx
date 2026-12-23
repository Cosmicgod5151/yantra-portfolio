"use client";
// Drag through the 50 real rounds of training. The slider moves the one number, so the marble, the blade and the
// boxes follow by themselves. While nobody drags, the marble's own roll moves the slider.
import { useEffect, useRef, useState } from "react";
import { world } from "@/engine/world";
import data from "../../../public/data/aircraft.json";
import { COUNTS, PLACES, ROUNDS, ROUND_AT, roundAt } from "./track";

const percent = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`, TARGET = data.targets.map50;

export function Rounds({ start, end }: { start: number; end: number }) {
  const [n, setN] = useState(data.best.round), hand = useRef({ to: 0, until: 0 }), shown = useRef(data.best.round);
  useEffect(() => {
    const read = () => {
      const now = Math.round(roundAt((world.progress - start) / (end - start))), h = hand.current;
      // The hand is ahead of the heavy marble: wait until it has caught up.
      if (performance.now() < h.until && now !== h.to) return;
      if (now === shown.current) return;
      shown.current = now;
      // The world may speak up while the page is still being drawn.
      queueMicrotask(() => setN(now));
    };
    read();
    return world.listen(read);
  }, [start, end]);
  const go = (to: number) => {
    hand.current = { to, until: performance.now() + 900 };
    setN((shown.current = to));
    const p = start + (end - start) * ROUND_AT[to - 1];
    if (world.reduced || !world.night) world.jump?.(p); else world.glide?.(p, 0.25);
  };
  const { map50, precision, recall } = ROUNDS[n - 1], { found, wrong } = COUNTS[n - 1];
  return (
    <div className="rounds" data-real="public/data/aircraft.json">
      <div className="score">
        <h2>{percent(map50, 1)}</h2>
        <p><b>Overall score</b> (mAP@50)<br />My target was {percent(TARGET)}</p>
      </div>
      <div className="rounds-play">
        <label htmlFor="round"><b>Round {n} of {ROUNDS.length}</b> Drag to see it learn</label>
        <div className="rounds-chart">
          <svg viewBox="0 0 500 100" preserveAspectRatio="none" aria-hidden="true">
            {ROUNDS.map((r, i) => <rect key={i} x={i * 10 + 1.5} y={100 - r.map50 * 100} width={7} height={r.map50 * 100} className={i + 1 === data.best.round ? "best" : i < n ? "past" : ""} />)}
            <line x1={0} x2={500} y1={100 - TARGET * 100} y2={100 - TARGET * 100} />
          </svg>
          <span>target {percent(TARGET)}</span><span className="best" style={{ left: `${data.best.round * 2 - 1}%` }}>best</span>
          <input id="round" type="range" min={1} max={ROUNDS.length} step={1} value={n} onChange={(e) => go(Number(e.target.value))}
            aria-valuetext={`Round ${n}. Score ${percent(map50, 1)}. It finds ${percent(recall)} of the damage: ${found} of ${PLACES} places here, with ${wrong} false alarms.`} />
        </div>
      </div>
      <ul className="keys">
        <li className="right"><b>{found} of {PLACES}</b> places found, {PLACES - found} missed<span className="more">. It finds {percent(recall)} of the damage (recall).</span></li>
        <li className="wrong"><b>{wrong} false alarms</b><span className="more">. {percent(precision)} of its boxes are right (precision).</span></li>
      </ul>
      <p className="note"><b>Illustration:</b> <span className="long">the aircraft and its damage are mine, </span>only the shares are real.</p>
      <p className="generous">The best is a little generous: I picked it on the same photos.</p>
    </div>
  );
}
