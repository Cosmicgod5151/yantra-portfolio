import type { ReactNode } from "react";
import Ask from "@content/stations/drowsiness/ask.mdx";
import Claim from "@content/stations/drowsiness/claim.mdx";
import Count from "@content/stations/drowsiness/count.mdx";
import Now from "@content/stations/drowsiness/now.mdx";
import type { V3 } from "@/engine/contract";
import { Beat, Gap } from "@/ui/Beat";
import { Pin } from "@/ui/Pin";
import { BASE, DROWSY, JOURNEY } from "./plan";
import { Pulse } from "./Pulse";
import "./words.css";

const { marks: m } = JOURNEY;
/** What is written on the base, under the bell and under the pillow. */
const SIGNS: { name: string; at: V3 }[] = [{ name: "awake", at: [-13.4, BASE.h / 2, BASE.front] }, { name: "drowsy", at: [12.6, BASE.h / 2, BASE.front] }];
const SHOWN: [number, number] = [0.06, 0.97];

/** The number beside the window it stands for: lit is awake, dark is drowsy. */
const Awake = ({ children }: { children: ReactNode }) => <span className="kept"><i className="pane lit" aria-hidden="true" />{children}</span>;
const Asleep = () => <span className="kept"><i className="pane" aria-hidden="true" /><b data-real="public/data/drowsiness.json">{DROWSY}</b></span>;

export default function Words() {
  return (
    <>
      <Gap hold={1.1} />
      {SIGNS.map((s) => <Pin key={s.name} station="drowsiness" at={s.at} during={SHOWN} className="sign">{s.name}</Pin>)}
      <Beat from={m.asks} to={m.asked} hold={1.2} className="drowsy ask">
        <div className="drowsy-words" data-quiet><Ask /><Pulse /></div>
        <p className="drawn">Illustration: this heartbeat is drawn, not recorded.</p>
      </Beat>
      <Beat from={m.claims} to={m.claimed} hold={0.5} className="drowsy claim">
        <div className="drowsy-words" data-quiet><Claim /></div>
      </Beat>
      <Beat from={m.counts} to={m.counted} hold={1.2} className="drowsy count">
        <div className="drowsy-words" data-quiet><Count components={{ Awake, Asleep }} /></div>
      </Beat>
      <Beat from={m.leaves} to={0.965} hold={1.1} className="drowsy now">
        <div className="drowsy-words" data-quiet><Now /></div>
      </Beat>
    </>
  );
}
