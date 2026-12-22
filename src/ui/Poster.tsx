// A still picture of a station. It fills the screen until the 3D arrives, and stays if it never does.
import { existsSync } from "node:fs";
import { join } from "node:path";

export function Poster({ src, first }: { src: string; first?: boolean }) {
  const has = (f: string) => existsSync(join(process.cwd(), "public", f));
  const wide = `${src}-wide.webp`, tall = `${src}-tall.webp`;
  if (!has(wide)) return null;
  return (
    <div className="poster" aria-hidden="true">
      <picture>
        {has(tall) && <source media="(max-aspect-ratio: 4/5)" srcSet={tall} />}
        <img src={wide} alt="" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} decoding="async" />
      </picture>
    </div>
  );
}
