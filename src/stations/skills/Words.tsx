import CoursesText from "@content/stations/skills/courses.mdx";
import TurnText from "@content/stations/skills/turn.mdx";
import type { V3 } from "@/engine/contract";
import { Beat, Gap } from "@/ui/Beat";
import { Pin } from "@/ui/Pin";
import { Marks, Reader } from "./Marks";
import { COURSES, YEARS } from "./courses";
import { GoTo } from "./GoTo";
import { ARM, ARMS, JOURNEY, RIM, RINGS, SCALE, TABLET, onScale } from "./plan";
import { PROJECTS, SKILLS } from "./rings";
import { Handle, Picked, Tag, Turn } from "./Turn";
import { turned } from "./view.mjs";
import "./words.css";

const { marks: m } = JOURNEY, rad = Math.PI / 180;
const TURNING: [number, number] = [m.rests - 0.03, m.asked], ROUND: [number, number] = [m.lands, m.gate], YEAR: [number, number] = [m.first - 0.02, 0.915];
const PLACES = COURSES.map((c) => onScale(c.at, TABLET.r, 2.6)), MIDDLE: V3 = [0, RIM.y, 0], EDGES = RINGS.map((r) => r.outer), COUNTS = SKILLS.map((r) => r.skills.length);
const tip = (deg: number) => { const r = ARM.at + ARM.long + 0.5; return turned(Math.cos(deg * rad) * r, RIM.y + Math.sin(deg * rad) * r, 0); };
/** Beside the pointer's head, on the left. */
const HEAD = turned(-2.4, RIM.y + RIM.outer + 1.7, 0);
const Count = () => <span data-real="content/certificates.json">{COURSES.length}</span>;

export default function Words() {
  return (
    <>
      <Gap hold={1.1} />
      <Handle counts={COUNTS} edges={EDGES} outer={RIM.outer} at={MIDDLE} during={ROUND} />
      <div aria-hidden="true">
        <Pin station="skills" at={HEAD} during={TURNING} align="right" className="arm"><Picked rings={SKILLS} /></Pin>
        {PROJECTS.slice(0, ARMS.length).map((p, i) => <Pin key={p.slug} station="skills" at={tip(ARMS[i])} during={TURNING} align={Math.cos(ARMS[i] * rad) > 0 ? "left" : "right"} className="arm"><Tag rings={SKILLS} project={i}>{p.title}</Tag></Pin>)}
        {YEARS.map((y) => <Pin key={y.year} station="skills" at={{ wide: onScale(y.at, SCALE.gutter + 1.3, 0.9), tall: onScale(Math.max(-0.62, Math.min(0.62, y.at)), 41.5) }} during={YEAR} className="year" data-real="content/certificates.json">{y.year}</Pin>)}
      </div>
      <Beat from={TURNING[0]} to={TURNING[1]} hold={1.6} className="skills rings">
        <div className="skills-words slab"><TurnText /><Turn rings={SKILLS} projects={PROJECTS} /></div>
      </Beat>
      <Beat from={m.first} to={m.last} hold={2.4} className="skills year-scale">
        <div className="skills-words" data-quiet>
          <CoursesText components={{ Count }} />
          <p className="hint">Point at a mark to read it, or press it to see the certificate on Coursera.</p>
          <Reader list={COURSES} />
        </div>
      </Beat>
      <Marks list={COURSES} places={PLACES} during={YEAR} />
      <Plain />
    </>
  );
}

/** Without the 3D: both controls still work, and below them stands everything at once. */
function Plain() {
  return (
    <div className="skills-plain">
      <h3>What I work with, and which project used it</h3>
      <dl>
        {SKILLS.map((r) => (
          <div key={r.name}>
            <dt>{r.name}</dt>
            <dd><ul>{r.skills.map((s) => <li key={s.name}>{s.name}{s.used.length > 0 && <>: {s.used.map((p, i) => <span key={p}>{i > 0 && ", "}<GoTo slug={PROJECTS[p].slug}>{PROJECTS[p].title}</GoTo></span>)}</>}</li>)}</ul></dd>
          </div>
        ))}
      </dl>
      <h3>Courses</h3>
      <ol data-real="content/certificates.json">{COURSES.map((c) => <li key={c.verify}><a href={c.verify} target="_blank" rel="noreferrer">{c.name}</a>, {c.issuer}, {c.month}</li>)}</ol>
    </div>
  );
}
