# Portfolio "Yantra"

The portfolio of Ashirwad Pratap Singh: an observatory that is also a marble machine. The design lives in `docs/SPEC.md`. Read it before any visual, audio or content work, and open `docs/concept-sketch.html` to see the mood.

## Rules that never bend

- **No source, no number.** Numbers come only from `content/facts.json`. To add one, add its source there first. Never estimate, round up or invent.
- **Real data only.** Visuals that show data read from `public/data`. Label illustrations as illustrations.
- **Vermilion `#E5372A` is only for the marble and things you can press.**
- **Sound starts only when the visitor asks for it.**
- **Never publish:** a phone number or the aircraft dataset photos.
- **Indence credit:** "Designed and built by Ashirwad Pratap Singh." Always show "Research prototype. Not a medical device and not clinically validated."
- Never publish, deploy or push without being asked.

## How to work here

- Stop where the prompt says stop. Ashirwad judges the look and the sound himself. The one exception is an overnight run he starts with `docs/OVERNIGHT.md`: then never stop to ask.
- Station work stays inside `src/stations/<slug>` and `content/stations/<slug>`. If a station needs an engine or shared UI change, write it in `docs/requests.md` instead.
- For UI work, use the `frontend-design` skill. For sound, use `earshot` first and `real-sound` for recordings. If the skill and the spec disagree, the spec wins.
- Before saying something is done, go through section 9 of the spec and show the evidence: screenshots, frame rates, check results.
- Explain things to Ashirwad in plain words, and lead with what changed and what he should look at.

## Data

- `public/data/README.md` describes every file. Grain order is fixed: grain `i` is always the same paper.
- `python scripts/facts.py check ...` compares every fact with its source again.
- The exporters read from COPIES of the Indence data. Never open the originals for writing.

## Commands

The site always uses port **3200** (his Indence app uses 3000 and 8000). Pass `--port` to the scripts in a parallel copy.

| Command | What it does |
|---|---|
| `npm run dev` | Develop at http://localhost:3200 |
| `npm run build`, `npm start` | Build, then serve the built site |
| `npm run check:claims` | Fails on an unknown fact or a number typed into the words. Reads the built pages too, so build first |
| `npm run check:site` | Builds, then opens the site at four sizes, by keyboard only, with reduced motion, without WebGL and on a slowed processor. `-- --no-build` and `-- --no-fps` skip parts |
| `npm run shoot -- --at opening:0.5,0.3 --size laptop,phone --name x` | Repeatable pictures at any point of the night, plus one contact sheet in `docs/morning`. All options are at the top of `scripts/shoot.mjs` |
| `npm run posters` | Remakes the still picture of every station in `public/posters`. Run it after a station's look changes |
| `npm run resume` | Prints `public/resume.pdf` from the last build. Run it after changing `content/read/resume.mdx`, `facts.json`, `profile.json` or `certificates.json` |
| `npm run listen` | Records any stretch of the night without speakers and measures it with earshot |
| `npm run sound` | Makes the sound bank again with earshot |
| `npm run lighthouse` | Lighthouse scores for the home page and `/read` |
| `/add-project <folder>` | Turns a finished project into a station (skill in `.claude/skills/add-project`). It uses `npm run add-project`, which builds one from a ready-made instrument in `src/instruments` |
| `npm run og` | Remakes `public/og.jpg`, the picture people see when the link is shared |
| `npm run typecheck`, `npm test` | Types, and tests for the engine's maths |

Stations and grain formations are found and baked by themselves before `dev` and `build` (`npm run stations`, `npm run bake`).

## How the code fits together

- **One number.** `src/engine/world.ts` holds `progress`, 0 to 1. Scrolling, "Let it run" and tests set it; everything else reads it. In development, `window.__world.seek(0.4)` jumps anywhere.
- **A station is a folder.** `src/engine/contract.ts` says what goes in it. No list to edit.
- **Buildings** come from `Mason` (`src/engine/mason.ts`): add shapes with a paint name and they become one draw call with three clean tones and the one shadow. Colours live in `src/engine/palette.ts`.
- **The marble's path** comes from `Track` (`src/engine/track.ts`): fall, hop and roll, already timed like something heavy.
- **Words** are MDX in `content/stations/<slug>`, placed by `Words.tsx` in beats. A beat says which stretch of the path it belongs to, so text can be any length.
