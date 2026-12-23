import CoursesText from "@content/stations/skills/courses.mdx";
import TurnText from "@content/stations/skills/turn.mdx";
import type { Layout, V3 } from "@/engine/contract";
import { Beat, Gap } from "@/ui/Beat";
import { Pin } from "@/ui/Pin";
import { Marks, Reader } from "./Marks";
import { COURSES, YEARS } from "./courses";
import { GoTo } from "./GoTo";
import { ARM, ARMS, JOURNEY, RIM, RINGS, SIGHT, SIGN, TABLET, onScale, signAt } from "./plan";
import { MOST, PROJECTS, SKILLS } from "./rings";
import { Handle, Picked, Tag, Turn } from "./Turn";
import { turned } from "./view.mjs";
import "./words.css";

const { marks: m } = JOURNEY, rad = Math.PI / 180;
const TURNING: [number, number] = [m.rests - 0.03, m.asked], ROUND: [number, number] = [m.lands, m.gate], YEAR: [number, number] = [m.first - 0.02, 0.915], SIGNS: [number, number] = [0.03, 0.985];
const PLACES = COURSES.map((c) => onScale(c.at, TABLET.r, 2.6)), MIDDLE: V3 = [0, RIM.y, 0], EDGES = RINGS.map((r) => r.outer), COUNTS = SKILLS.map((r) => r.skills.length);
/** The arms stand elsewhere on a phone, so their angles are a pair. */
const tip = (deg: number) => { const r = ARM.at + ARM.long + 0.5; return turned(Math.cos(deg * rad) * r, RIM.y + Math.sin(deg * rad) * r, 0); };
/** The left side of the sight, over each ring. */
const SIGHTS = RINGS.map((r) => turned(-SIGHT + 0.25, RIM.y + (r.inner + r.outer) / 2, 2.8));
/** The upper part of a year's sign, on its face: the course in front hides the rest. */
const sign = (at: number, layout: Layout): V3 => { const [x, y, z] = signAt(at, layout), n = turned(0, 0, 0.3); return [x + n[0], y + SIGN[layout][1] - (layout === "tall" ? 1.5 : 1), z + n[2]]; };
const Count = () => <span data-real="content/certificates.json">{COURSES.length}</span>;

export default function Words() {
  return (
    <>
      <Gap hold={1.1} />
      <Handle counts={COUNTS} edges={EDGES} outer={RIM.outer} at={MIDDLE} during={ROUND} />
      <div aria-hidden="true">
        {RINGS.map((r, i) => <Pin key={r.outer} station="skills" at={SIGHTS[i]} during={TURNING} align="right" className="sk-flag"><Picked rings={SKILLS} ring={i} /></Pin>)}
        {Array.from({ length: Math.min(MOST, ARMS.wide.length) }, (_, i) => <Pin key={i} station="skills" at={{ wide: tip(ARMS.wide[i]), tall: tip(ARMS.tall[i]) }} during={TURNING} align="left" className="sk-arm"><Tag rings={SKILLS} projects={PROJECTS} arm={i} /></Pin>)}
        {YEARS.map((y) => <Pin key={y.year} station="skills" at={{ wide: sign(y.first, "wide"), tall: sign(y.first, "tall") }} during={SIGNS} className="sk-year" data-real="content/certificates.json">{y.year}</Pin>)}
      </div>
      <Beat from={TURNING[0]} to={TURNING[1]} hold={1.6} className="sk-beat sk-rings">
        <div className="sk-words slab"><TurnText /><Turn rings={SKILLS} projects={PROJECTS} /></div>
      </Beat>
      <Beat from={m.first} to={m.last} hold={2.4} className="sk-beat sk-years">
        <div className="sk-words" data-quiet>
          <CoursesText components={{ Count }} />
          <p className="sk-hint">Point at a mark to read it, or press it to see the certificate on Coursera.</p>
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
    <div className="sk-plain">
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
