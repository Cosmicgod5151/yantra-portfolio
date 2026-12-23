// The plain page: every fact on the site, for people in a hurry, screen readers and old computers.
// No 3D, no scripts of its own. A new project appears here by itself once it has a
// content/stations/<slug>/read.mdx: a line "export const order = 7", a title, one line, then the rest.
import type { Metadata } from "next";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { MDXContent } from "mdx/types";
import profile from "@content/profile.json";
import Certificates from "@content/read/certificates.mdx";
import Colophon from "@content/read/colophon.mdx";
import Education from "@content/read/education.mdx";
import Strongest from "@content/read/strongest.mdx";
import Contact from "@content/stations/contact/read.mdx";
import Opening from "@content/stations/opening/read.mdx";
import Skills from "@content/stations/skills/read.mdx";
import { stations } from "@/stations/generated/data";
import { Title, words } from "./parts";
import s from "./read.module.css";

export const metadata: Metadata = {
  title: "Projects, skills and contact",
  description: "What Ashirwad Pratap Singh has built, on one plain page with a source for every number: AI systems that check their own work, and websites. Open to roles and website projects.",
};

const STATIONS = join(process.cwd(), "content", "stations"), NOT_PROJECTS = ["opening", "skills", "contact"];
async function projects(): Promise<{ slug: string; order: number; Words: MDXContent }[]> {
  const slugs = readdirSync(STATIONS).filter((d) => !NOT_PROJECTS.includes(d) && existsSync(join(STATIONS, d, "read.mdx")));
  const all = await Promise.all(slugs.map(async (slug) => {
    const { default: Words, order } = await import(`@content/stations/${slug}/read.mdx`);
    return { slug, order: Number(order ?? 99), Words };
  }));
  return all.sort((a, b) => a.order - b.order);
}

const links = [
  { name: "GitHub", href: profile.links.github }, { name: "LinkedIn", href: profile.links.linkedin },
  { name: "Resume (PDF)", href: "/resume.pdf" }, { name: "See it as a night", href: "/" },
];

export default async function Read() {
  return (
    <main className={`read ${s.page}`}>
      <div className={s.band} aria-hidden="true" />
      <header className={`${s.part} ${s.first}`}>
        <Title as="h1" text={profile.name} em={3.1} lines={profile.name.split(" ")} />
        <div className={s.lead}><Opening components={words} /></div>
        <p>{profile.role} Based in {profile.location}.</p>
        <ul className={s.links}>
          <li><a href={`mailto:${profile.links.email}`} data-real="content/profile.json">{profile.links.email}</a></li>
          {links.map((l) => <li key={l.name}><a href={l.href}>{l.name}</a></li>)}
        </ul>
        <nav aria-label="On this page"><ul className={s.jump}>
          {stations.filter((x) => x.slug !== "opening").map((x) => <li key={x.slug}><a href={`#${x.slug}`}>{x.title}</a></li>)}
        </ul></nav>
        <div className={s.strongest}><Strongest components={words} /></div>
      </header>
      <section aria-label="Projects">
        {(await projects()).map(({ slug, Words }) => <section key={slug} id={slug} className={`${s.part} ${s.project}`}><Words components={words} /></section>)}
      </section>
      <section id="skills" className={s.part}><Skills components={words} /></section>
      <section id="certificates" className={s.part}><Certificates components={words} /></section>
      <section id="education" className={s.part}><Education components={words} /></section>
      <section id="contact" className={s.part}><Contact components={words} /></section>
      <footer className={`${s.part} ${s.colophon}`}><Colophon components={words} /></footer>
    </main>
  );
}
