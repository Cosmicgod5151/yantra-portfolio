import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import profile from "@content/profile.json";
import Fork from "@content/stations/contact/fork.mdx";
import Grains from "@content/stations/contact/grains.mdx";
import GrainsShort from "@content/stations/contact/grains-short.mdx";
import Hiring from "@content/stations/contact/hiring.mdx";
import Made from "@content/stations/contact/made.mdx";
import Morning from "@content/stations/contact/morning.mdx";
import Website from "@content/stations/contact/website.mdx";
import { Beat, Gap } from "@/ui/Beat";
import { FAMILY } from "../../../scripts/lib/papers.mjs";
import { stations } from "@/stations/generated/data";
import { Again, GoTo } from "./Again";
import { Choice } from "./Choice";
import { Names } from "./Names";
import { JOURNEY } from "./plan";
import "./words.css";

/** An email that is already begun: a subject, and the questions worth answering first. */
const letter = (subject: string, lines: string[] = []) =>
  `mailto:${profile.links.email}?subject=${encodeURIComponent(subject)}${lines.length ? `&body=${encodeURIComponent(["Hi Ashirwad,", "", ...lines, ""].join("\r\n"))}` : ""}`;
const LETTERS = {
  hiring: { name: "Email me about a role", href: letter("An AI/ML role", ["The team:", "The role:", "What we are building:"]) },
  website: { name: "Email me about a website", href: letter("A website", ["What it is for:", "When we need it:", "Sites we like:"]) },
  else: { name: "Write to me", href: letter("Hello from your website") },
};
const Address = () => <a className="address" href={LETTERS.else.href} data-real="content/profile.json">{profile.links.email}</a>;
const Links = () => (
  <ul className="contact-links">
    <li><a href="/resume.pdf">Resume</a></li>
    <li><a href={profile.links.linkedin}>LinkedIn</a></li>
    <li><a href={profile.links.github}>GitHub</a></li>
  </ul>
);
/** Shown only while its side is chosen. */
const Side = ({ of, children }: { of: keyof typeof LETTERS; children: ReactNode }) => <div className={`side for-${of}`}>{children}</div>;
const Write = ({ to }: { to: keyof typeof LETTERS }) => <a className="block-button" href={LETTERS[to].href}>{LETTERS[to].name}</a>;

/** What each heap holds: the topics of its colour family, counted in the data itself. */
const papers = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "papers.json"), "utf8")) as { topics: { id: string; count: number }[] };
const HEAPS = [["Other or general", "Papers on other cancers, or on cancer in general"], ["Digestive system", "Bowel, stomach, liver and pancreas"], ["Breast, ovary, womb", "Breast, ovary, womb and cervix"], ["Lung, head, skin", "Lung, head and neck, brain and skin"], ["Blood, urinary, prostate", "Blood, prostate, kidney and bladder"]].map(([short, names], f) =>
  ({ short, names, count: papers.topics.filter((t) => FAMILY[t.id as keyof typeof FAMILY] === f).reduce((n, t) => n + t.count, 0) }));

/** The station for clients, once it is built. */
const hasArteniq = stations.some((s) => s.slug === "arteniq");

const { marks } = JOURNEY.wide;

export default function Words() {
  return (
    <>
      <Gap hold={1.1} />
      <Beat from={marks.settled} to={marks.free} hold={1.4} className="contact fork">
        <div className="contact-words" data-quiet>
          <Choice question={<h2>Which way?</h2>}><Fork /></Choice>
          <div className="sides" aria-live="polite">
            <Side of="else"><p>Something else? Write to <Address /></p></Side>
            <Side of="hiring"><Hiring /><div className="contact-press"><Write to="hiring" /><Links /></div><p className="or">or <Address /></p></Side>
            <Side of="website"><Website /><div className="contact-press"><Write to="website" />{hasArteniq && <ul className="contact-links"><li><GoTo slug="arteniq">See one I made for a studio</GoTo></li></ul>}</div><p className="or">or <Address /></p></Side>
          </div>
        </div>
      </Beat>
      <div className="sunrise"><Gap hold={0.6} /></div>
      <Names list={HEAPS} />
      <Beat from={marks.up - 0.025} to={1} hold={0.6} className="contact morning">
        <div className="contact-words" data-quiet>
          <h2>Good morning.</h2>
          <div className="morning-say"><Morning /></div>
          <Choice question={<span className="unseen">Why are you writing?</span>} />
          <div className="letter">
            <div className="contact-press">
              <Side of="else"><Write to="else" /></Side><Side of="hiring"><Write to="hiring" /></Side><Side of="website"><Write to="website" /></Side>
              <Links />
            </div>
            <p className="by-hand"><span className="more">No mail app? </span><Address /></p>
          </div>
        </div>
        <div className="contact-end">
          <div className="small">
            <div className="long"><Grains /></div>
            <div className="short"><GrainsShort /></div>
            <ul className="key" aria-label="What the five heaps hold">{HEAPS.map((h) => <li key={h.short}><i aria-hidden="true" />{h.short}</li>)}</ul>
            <Made />
          </div>
          <div className="contact-press"><Again /><a className="line-button" href="/read">Read instead</a></div>
        </div>
      </Beat>
    </>
  );
}
