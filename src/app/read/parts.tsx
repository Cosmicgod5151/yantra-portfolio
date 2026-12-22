// The pieces that the words of /read are set with. The words themselves are plain markdown in
// content/stations/<slug>/read.mdx and content/read; these can be used there without importing them.
import certificates from "@content/certificates.json";
import facts from "@content/facts.json";
import profile from "@content/profile.json";
import type { MDXComponents } from "mdx/types";
import { Children, isValidElement, type CSSProperties, type ReactNode } from "react";
import { Fact } from "@/ui/Fact";
import { fitTitle } from "./title";
import s from "./read.module.css";

/** A title whose lines are all as wide as its column. */
export function Title({ as: Tag = "h2", text, em, lines }: { as?: "h1" | "h2"; text: string; em?: number; lines?: string[] }) {
  const t = fitTitle(text, em, lines);
  return (
    <Tag className={s.title} style={{ "--em": t.em } as CSSProperties}>
      {t.lines.map((l) => <span key={l.text} style={{ fontStretch: `${l.cut}%`, letterSpacing: `${l.space}em`, marginLeft: `${-l.pull}em` }}>{l.text} </span>)}
    </Tag>
  );
}

/** "47 of 49", the way the fact's own sentence says it. */
export function shareText(id: string): string {
  const share = facts.facts.find((f) => f.id === id)?.say.match(/\d[\d,]* of \d[\d,]*/)?.[0];
  if (!share) throw new Error(`The sentence of the fact "${id}" doesn't say "so many of so many".`);
  return share;
}
const Share = ({ id }: { id: string }) => <Fact id={id}>{shareText(id)}</Fact>;

/** A line of a list that starts with a number or a bold word: that stands in a column of its own, like a mark on a scale. */
const NUMBERS: unknown[] = [Fact, Share];
function Item({ children }: { children?: ReactNode }) {
  const [first, ...rest] = Children.toArray(children), number = isValidElement(first) && NUMBERS.includes(first.type);
  if (!number && !(isValidElement(first) && first.type === "strong")) return <li>{children}</li>;
  return <li className={number ? s.mark : `${s.mark} ${s.named}`}><span className={number ? s.number : s.name}>{first}</span><span>{rest}</span></li>;
}
/** A markdown list whose order matters. Written with dashes, because a typed "1." would be a number without a source. */
function Steps({ children }: { children?: ReactNode }) {
  return <ol>{Children.toArray(children).map((c) => (isValidElement<{ children?: ReactNode }>(c) && c.type === "ul" ? c.props.children : c))}</ol>;
}

const Heading = ({ children }: { children?: ReactNode }) => <h3 id={String(children).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}>{children}</h3>;
const Note = ({ children }: { children?: ReactNode }) => <div className={s.note}>{children}</div>;

/** "Git, Ultralytics YOLO", with short names never broken over two lines. */
export const listed = (names: string[]) => names.map((n, i) => <span key={n}><span style={n.split(" ").length < 3 ? { whiteSpace: "nowrap" } : undefined}>{n}{i < names.length - 1 && ","}</span>{" "}</span>);

function Skills() {
  const groups: Record<string, string[]> = { ...profile.skills, Spoken: profile.spoken };
  return <dl className={`${s.table} ${s.named}`}>{Object.entries(groups).map(([name, list]) => <div key={name}><dt className={s.name}>{name}</dt><dd>{listed(list)}</dd></div>)}</dl>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"];
/** "2024-11" is "Nov 2024". */
export const month = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
function Certificates() {
  const all = certificates.certificates;
  const list = (featured: boolean) => (
    <ul className={s.table}>
      {all.filter((c) => c.featured === featured).map((c) => (
        <li key={c.verify}>
          <span className={s.when}>{month(c.finished)}</span>
          <span><a href={c.verify}>{c.name}</a> <span className={s.from}>{c.issuer}{"nameOnCertificate" in c && `. The certificate itself says “${c.nameOnCertificate}”.`}</span></span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={s.certificates} data-real="content/certificates.json">
      <p>{all.length} courses on Coursera, the ones closest to my work first. Each name opens its certificate there.</p>
      {list(true)}
      {list(false)}
    </div>
  );
}

function Education() {
  const e = profile.education;
  return <dl className={s.table} data-real="content/profile.json"><div><dt className={s.when}>{e.finishes}</dt><dd>{e.degree} <span className={s.from}>{e.place}. I am in my final year.</span></dd></div></dl>;
}

const Email = () => <p className={s.email}><a href={`mailto:${profile.links.email}`} data-real="content/profile.json">{profile.links.email}</a></p>;

export const words = {
  h2: ({ children }) => <Title text={String(children)} />,
  h3: Heading, li: Item, Share, Steps, Note, Skills, Certificates, Education, Email,
} satisfies MDXComponents;
