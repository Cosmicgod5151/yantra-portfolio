// How the site was made. Set like the plain page, because it is one.
import type { Metadata } from "next";
import Story from "@content/making-of/making-of.mdx";
import { Title, words } from "../read/parts";
import s from "../read/read.module.css";

export const metadata: Metadata = {
  title: "How this site was made",
  description: "One person, a page of rules and a team of AI agents that were never allowed to check their own work.",
};

export default function MakingOf() {
  return (
    <main className={`read ${s.page}`}>
      <div className={s.band} aria-hidden="true" />
      <article className={`${s.part} ${s.first} ${s.project}`}>
        <Title as="h1" text="How this site was made" lines={["How this", "site was made"]} />
        <Story components={words} />
        <p><a href="/">See the night</a>, or <a href="/read">read about the projects</a>.</p>
      </article>
    </main>
  );
}
