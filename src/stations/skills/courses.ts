// The courses in the order they were finished, and where each stands on the year scale.
// Straight from content/certificates.json: a new certificate there gets a tablet here by itself.
import file from "@content/certificates.json";

export interface Course {
  name: string; issuer: string; verify: string; featured: boolean;
  /** "January 2025", and the year alone. */
  month: string; year: string;
  /** Its place on the scale: an angle from the middle, right is positive. */
  at: number;
}
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** How far the first and the last stand from the middle, and how much wider the gap is when the month changes. */
const REACH = (41.5 * Math.PI) / 180, GAP = 0.8;

export const COURSES: Course[] = (() => {
  const list = [...file.certificates].sort((a, b) => a.finished.localeCompare(b.finished) || Number(b.featured) - Number(a.featured));
  let x = 0;
  const xs = list.map((c, i) => (i ? (x += 1 + (c.finished === list[i - 1].finished ? 0 : GAP)) : 0));
  return list.map((c, i) => ({ name: c.name, issuer: c.issuer, verify: c.verify, featured: c.featured, month: `${MONTHS[Number(c.finished.slice(5)) - 1]} ${c.finished.slice(0, 4)}`, year: c.finished.slice(0, 4), at: (xs[i] / x) * 2 * REACH - REACH }));
})();
/** Every year on the scale: its first course, and where it begins (the first year begins with the scale). */
export const YEARS = [...new Set(COURSES.map((c) => c.year))].map((year) => {
  const own = COURSES.filter((c) => c.year === year), i = COURSES.indexOf(own[0]);
  return { year, first: own[0].at, from: i ? (COURSES[i - 1].at + own[0].at) / 2 : null };
});
