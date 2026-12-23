// Where a visitor who jumps to a station should arrive.
/** At its first words, not on the way in. */
export function door({ slug, start, end }: { slug: string; start: number; end: number }) {
  const beat = document.getElementById(slug)?.querySelector<HTMLElement>("[data-from]"), from = Number(beat?.dataset.from ?? 0), to = Number(beat?.dataset.to ?? 0);
  return start === 0 ? 0 : start + (end - start) * (from + (to - from) * 0.3) + 1e-4;
}
