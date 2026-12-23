// What stands on the three rings: every skill of content/profile.json, and every skill a station says it used.
// A new project appears here by itself. Only the page's server side and the 3D read this file.
import profile from "@content/profile.json";
import { stations } from "@/stations/generated/data";

export interface Project { slug: string; title: string }
export interface Skill { name: string; /** Which projects used it: places in PROJECTS. */ used: number[] }
export interface Ring { name: string; skills: Skill[] }

const GROUPS: Record<string, string[]> = { Languages: ["Languages"], AI: ["AI", "Libraries"], Engineering: ["Engineering", "Web"] };
/** The same thing under two names. The profile's name is the one shown. */
const SAME: Record<string, string> = { "Natural language processing": "NLP", "Sklearn": "Scikit-learn", "Transformers": "Hugging Face Transformers", "YOLO": "Ultralytics YOLO" };
const proper = (s: string) => SAME[s] ?? s;

const used = stations.filter((s) => s.skills.length > 0);
/** This station's own list says what the site itself is made with. */
export const PROJECTS: Project[] = used.map((s) => ({ slug: s.slug === "skills" ? "opening" : s.slug, title: s.slug === "skills" ? "This site" : s.title }));

export const SKILLS: Ring[] = (() => {
  const known = profile.skills as Record<string, string[]>, lists = Object.entries(GROUPS).map(([name, groups]) => ({ name, names: groups.flatMap((g) => known[g] ?? []) }));
  // A group nobody has sorted yet still gets a place.
  for (const [g, names] of Object.entries(known)) if (!Object.values(GROUPS).flat().includes(g)) lists[2].names.push(...names);
  for (const s of used) for (const skill of s.skills.map(proper)) {
    if (lists.some((l) => l.names.includes(skill))) continue;
    // Not in the profile: it goes where most of that project's other skills are.
    const count = (l: { names: string[] }) => s.skills.map(proper).filter((x) => l.names.includes(x)).length;
    lists[count(lists[2]) > count(lists[1]) ? 2 : 1].names.push(skill);
  }
  return lists.map(({ name, names }) => {
    const skills = names.map((n) => ({ name: n, used: used.flatMap((s, i) => (s.skills.map(proper).includes(n) ? [i] : [])) }));
    // The ones with something to show come first round the ring.
    return { name, skills: [...skills].sort((a, b) => b.used.length - a.used.length) };
  });
})();
/** The most projects any one skill was used in: that many arms are needed. */
export const MOST = Math.max(...SKILLS.flatMap((r) => r.skills.map((s) => s.used.length)));
