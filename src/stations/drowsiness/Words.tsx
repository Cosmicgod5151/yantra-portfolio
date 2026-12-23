import type { CSSProperties, ReactNode } from "react";
import Ask from "@content/stations/drowsiness/ask.mdx";
import Claim from "@content/stations/drowsiness/claim.mdx";
import Count from "@content/stations/drowsiness/count.mdx";
import Now from "@content/stations/drowsiness/now.mdx";
import type { V3 } from "@/engine/contract";
import { Beat, Gap } from "@/ui/Beat";
import { Pin } from "@/ui/Pin";
import { BASE, BLOCK, DROWSY, JOURNEY } from "./plan";
import { Pulse } from "./Pulse";
import { RIGHT, UP } from "./pulse.mjs";
import { TALL, WIDE } from "./station";
import "./words.css";

const { marks: m } = JOURNEY;
/** The two ends of the scale, written on the blocks under the bell and the pillow. */
const SIGNS = (["awake", "drowsy"] as const).map((name) => ({ name, at: [BLOCK[name].x, BASE.h + BLOCK.h / 2, BLOCK.z + BLOCK.d / 2] as V3 }));
/** Where a sign is on the still picture that stands in for the 3D: in units from the picture's middle, right and down. */
const onPoster = (p: V3, [a, b]: readonly number[], off: number) => { const dot = (v: V3) => v[0] * p[0] + v[1] * p[1] + v[2] * p[2]; return [dot(RIGHT) + a, off - dot(UP) - b]; };
const SHOWN: [number, number] = [0.06, 0.97];

/** The number beside the window it stands for: lit is awake, dark is drowsy. */
const Awake = ({ children }: { children: ReactNode }) => <span className="kept"><i className="pane lit" aria-hidden="true" />{children}</span>;
const Asleep = () => <span className="kept"><i className="pane" aria-hidden="true" /><b data-real="public/data/drowsiness.json">{DROWSY}</b></span>;

export default function Words() {
  return (
    <>
      <Gap hold={1.1} />
      {SIGNS.map((s) => <Pin key={s.name} station="drowsiness" at={s.at} during={SHOWN} className="sign">{s.name}</Pin>)}
      <div className="stands-in" aria-hidden="true"><div>
        {SIGNS.map(({ name, at }) => { const [x, y] = onPoster(at, WIDE, 0.02 * WIDE[3]), [tx, ty] = onPoster(at, TALL, 0); return <span key={name} style={{ "--x": x, "--y": y, "--tx": tx, "--ty": ty } as CSSProperties}>{name}</span>; })}
      </div></div>
      <Beat from={m.asks} to={m.asked} hold={1.2} className="drowsy ask">
        <div className="drowsy-words" data-quiet><Ask /><Pulse /></div>
        <p className="drawn">Illustration: the heartbeat is drawn and the network isn’t running.</p>
      </Beat>
      <Beat from={m.claims} to={m.claimed} hold={0.5} className="drowsy claim">
        <div className="drowsy-words" data-quiet><Claim /></div>
      </Beat>
      <Beat from={m.counts} to={m.counted} hold={1.2} className="drowsy count">
        <div className="drowsy-words" data-quiet><Count components={{ Awake, Asleep }} /></div>
      </Beat>
      <Beat from={m.plans} to={m.planned} hold={1.1} className="drowsy now">
        <div className="drowsy-words" data-quiet><Now /></div>
      </Beat>
    </>
  );
}
