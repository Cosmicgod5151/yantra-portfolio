// The resume as one A4 page. Not in any menu: scripts/resume.mjs prints it to public/resume.pdf.
// The words are in content/read/resume.mdx, the numbers in content/facts.json. In the PDF a number is
// a link to its source, and the font comes in plain cuts, because PDFs can't hold a variable font well.
import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import certificates from "@content/certificates.json";
import facts from "@content/facts.json";
import profile from "@content/profile.json";
import Resume from "@content/read/resume.mdx";
import { factText } from "@/ui/facts";
import { COUNTED, listed, month, shareText } from "../parts";
import s from "./resume.module.css";

const font = localFont({
  src: [
    { path: "../../../../node_modules/@fontsource/anek-latin/files/anek-latin-latin-400-normal.woff2", weight: "400" },
    { path: "../../../../node_modules/@fontsource/anek-latin/files/anek-latin-latin-700-normal.woff2", weight: "700" },
    { path: "../../../../node_modules/@fontsource/anek-latin/files/anek-latin-latin-800-normal.woff2", weight: "800" },
  ],
  variable: "--font-resume", display: "block", preload: false,
});

export const metadata: Metadata = {
  title: { absolute: `${profile.name}, resume` },
  description: `The resume of ${profile.name}. ${profile.role}`,
  robots: { index: false },
};

function Sourced({ id, children }: { id: string; children?: ReactNode }) {
  const fact = facts.facts.find((f) => f.id === id);
  if (!fact) throw new Error(`Unknown fact "${id}". Add it to content/facts.json with its source first.`);
  const text = children ?? factText(fact), url = (fact.source as { url?: string }).url;
  return url ? <a className={s.number} href={url} data-fact={id}>{text}</a> : <b className={s.number} data-fact={id}>{text}</b>;
}
const Skills = () => (
  <dl>{Object.entries({ ...profile.skills, Spoken: profile.spoken }).map(([name, list]) => <div key={name}><dt>{name}</dt><dd>{listed(list)}</dd></div>)}</dl>
);
const Education = () => (
  <dl data-real="content/profile.json"><div><dt>{profile.education.finishes}</dt><dd>{profile.education.degree}<br />{profile.education.place}. Final year.</dd></div></dl>
);
function Certificates() {
  const all = certificates.certificates, shown = all.filter((c) => c.featured);
  return (
    <div data-real="content/certificates.json">
      <dl>{shown.map((c) => <div key={c.verify}><dt>{month(c.finished)}</dt><dd><a href={c.verify}>{c.name}</a>, {c.issuer}</dd></div>)}</dl>
      <p className={s.note}>All on Coursera, and {all.length - shown.length} more. Each name opens its certificate.</p>
    </div>
  );
}
/** Title in the margin, words beside it. A grid, so that the PDF holds title and words in reading order. */
const Part = ({ title, children }: { title: string; children?: ReactNode }) => <section className={s.part}><h2>{title}</h2><div>{children}</div></section>;
const words = {
  Part, Fact: Sourced, Skills, Education, Certificates,
  Share: ({ id }: { id: string }) => <Sourced id={id}>{shareText(id)}</Sourced>,
  Counted: ({ id }: { id: string }) => <b className={s.number} data-real={COUNTED[id].file}>{COUNTED[id].value}</b>,
  Note: ({ children }: { children?: ReactNode }) => <div className={s.note}>{children}</div>,
};

const bare = (url: string) => url.replace(/^https?:\/\//, ""), [role, ...rest] = profile.role.split(". ");
export default function ResumePage() {
  return (
    <main className={`${font.variable} ${s.sheet}`}>
      <div className={s.band} aria-hidden="true" />
      <header className={s.head}>
        <h1>{profile.name}</h1>
        <p><b>{role}.</b> {rest.join(". ")}</p>
        <address data-real="content/profile.json">
          <span>{profile.location}</span>
          <a href={`mailto:${profile.links.email}`}>{profile.links.email}</a>
          <a href={profile.links.github}>{bare(profile.links.github)}</a>
          <a href={profile.links.linkedin}>{bare(profile.links.linkedin)}</a>
        </address>
      </header>
      <Resume components={words} />
      <p className={`${s.note} ${s.foot}`}>Bold numbers open their source, wherever it is public.</p>
    </main>
  );
}
