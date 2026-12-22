// Finds every station folder and lists it, so adding a project never means editing the engine.
// A station is a folder in src/stations with a station.ts, a Scene.tsx and a Words.tsx.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = join(root, "src", "stations");
const out = join(dir, "generated");
const slugs = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, "station.ts")))
  .map((d) => d.name)
  .sort();

const id = (slug) => "s_" + slug.replace(/[^a-z0-9]/gi, "_");
const missing = [];
for (const slug of slugs) for (const f of ["Scene.tsx", "Words.tsx"]) if (!existsSync(join(dir, slug, f))) missing.push(`src/stations/${slug}/${f}`);
if (missing.length) {
  console.error("Missing files:\n  " + missing.join("\n  "));
  process.exit(1);
}

const note = "// Written by scripts/stations.mjs. Do not edit.\n";
const files = {
  "data.ts": note + 'import type { Station } from "@/engine/contract";\n' +
    slugs.map((s) => `import ${id(s)} from "../${s}/station";\n`).join("") +
    `\nexport const stations: Station[] = [${slugs.map(id).join(", ")}].sort((a, b) => a.order - b.order);\n`,
  "scenes.ts": note + 'import type { SceneModule } from "@/engine/contract";\n' +
    `\nexport const scenes: Record<string, () => Promise<SceneModule>> = {\n${slugs.map((s) => `  "${s}": () => import("../${s}/Scene"),\n`).join("")}};\n`,
  "words.ts": note + 'import type { ComponentType } from "react";\n' +
    slugs.map((s) => `import ${id(s)} from "../${s}/Words";\n`).join("") +
    `\nexport const words: Record<string, ComponentType> = {\n${slugs.map((s) => `  "${s}": ${id(s)},\n`).join("")}};\n`,
};
mkdirSync(out, { recursive: true });
for (const [name, text] of Object.entries(files)) {
  const path = join(out, name);
  if (!existsSync(path) || readFileSync(path, "utf8") !== text) writeFileSync(path, text);
}
console.log(`stations: ${slugs.join(", ") || "none yet"}`);
