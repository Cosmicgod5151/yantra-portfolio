import { Beat } from "@/ui/Beat";
import { STAGE, unit } from "@/engine/frame";
import { FRAME } from "./plan";

export default function Words() {
  return (
    <Beat from={0} to={1} hold={2} side="left" className="rough">
      <style>{`
main { container-type: inline-size; }
.rough { --u: ${unit("wide", FRAME.wide.fit)}; }
.rough .beat-stay { padding: 0; display: block; }
.rough .box { position: absolute; top: calc(${STAGE.wide.ground} * 100svh); left: 4.44cqw; right: 4.44cqw; padding-top: calc(var(--u) * 1.7); }
.rough h1 { font-size: calc(var(--u) * 6); line-height: .95; font-weight: 800; letter-spacing: -.01em; white-space: nowrap; }
.rough p { font-size: calc(var(--u) * 1.22); line-height: 1.4; width: calc(var(--u) * 26); }
.rough .btns { display: flex; gap: 0; }
.rough .btns b { background: var(--vermilion); padding: 0 24px; height: 50px; line-height: 52px; font-size: 20px; } .rough .btns b + b { background: var(--bone); color: var(--ink); }
.rough .box { display: grid; grid-template-columns: calc(var(--u) * 53.6) 1fr; row-gap: calc(var(--u) * 1); align-items: end; }
.rough .box > :nth-child(2) { grid-column: 2; }
@media (max-aspect-ratio: 4/5) { .rough { --u: ${unit("tall", FRAME.tall.fit)}; } .rough .box { top: calc(${STAGE.tall.ground} * 100svh); display: grid; grid-template-columns: 1fr; row-gap: 12px; justify-items: start; } .rough .box > :nth-child(2) { grid-column: 1; } .rough h1 { font-size: calc(var(--u) * 3.18); } .rough p { font-size: 17px; width: auto; } }
`}</style>
      <div className="box">
        <h1>I build instruments.</h1>
        <p>AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects.</p>
        <div className="btns"><b>Drop the marble</b><b>Read instead</b></div>
        <div style={{ fontSize: 19, fontWeight: 600 }}>Resume &nbsp; GitHub &nbsp; LinkedIn</div>
      </div>
    </Beat>
  );
}
