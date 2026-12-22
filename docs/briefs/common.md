# Brief for every agent

You are one of several agents building Ashirwad's portfolio tonight. He is asleep. **Never ask, never wait: decide, and say what you decided.**

## Read first
1. `CLAUDE.md`, then all of `docs/SPEC.md`. The spec is the source of truth.
2. `docs/OVERNIGHT.md`: "Ground rules for tonight", "Working with many agents" and "What makes it good".
3. The mood: `docs/concept-sketch.html`. Pictures of it are in the folder your task names. The sketch is flat; the site is 3D.
4. `src/engine/contract.ts`, and the comments at the top of each file you use in `src/engine`.

## Your copy
Your task gives you a folder (a git worktree) and a port. Work only there. Never touch the main folder, another agent's copy or any other project on this computer. Commit on your own branch when something works, never on `main`, and never push.
Read `inbox/` from the main folder by its full path; it isn't in your copy. Never write there.

## Rules that never bend
- No publishing, deploying, pushing, signing in, contacting anyone or spending money. npm packages only, and only if you really need one. Don't download anything else.
- No source, no number. Numbers in words go through `<Fact id="..." />`. Drawings of real data read `public/data`. If you show a digit that comes straight from `public/data`, put it inside an element with `data-real="public/data/<file>"`.
- Vermilion `#E5372A` only on the marble and on things people can press.
- Never: glow, bloom, glass panels, gradient text, film grain, all-caps labels, small labels above headings, rows of identical rounded cards, purple-blue gradients.
- No phone number, no aircraft dataset photos.
- Words: plain, short, specific, sentence case. A recruiter with no ML background understands them and an ML engineer finds nothing wrong. No hype, no exclamation marks, no em dashes.

## Look at your own work
You can see pictures: take them, then open the PNG files with the Read tool. Do this often. Judge single pictures at full size, not only the small sheet.
- Fast loop: run `npx next dev -p <port>` in the background, then
  `node scripts/shoot.mjs --port <port> --at opening:0,opening:0.5@0.5 --size laptop,phone --name try --out shots`
  Singles land in `shots/<name>/`. `@0.5` forces a time of night (0 dusk, 0.5 midnight, 1 dawn).
- `?shoot` freezes the clock, so the same command always gives the same picture. `window.__world.seek(0.3)` jumps anywhere.
- The first dev request compiles for a while. If a picture looks half-loaded, take it again before changing code.

## Share the computer
10 cores, up to 8 agents. Run one build or one browser at a time. Don't measure frame rates unless your task says so: the numbers are wrong while others work. Stop every server you start, by its process id. **Never kill processes by name**: other agents and Ashirwad's own programs use node and Edge too.
Keep any single command under about a minute; run longer ones in the background.

## Before you finish
`npx tsc --noEmit`, `npm run build` and `npm run check:claims` must pass in your copy. Commit your work on your branch.

## Send back (this is read by the lead, not by Ashirwad)
1. What you built, in a few lines, and the files you changed or added.
2. Full paths of your best pictures.
3. Real output of the checks.
4. What is still weak, honestly, and what you would do next.
5. Anything you needed from the engine or shared UI and couldn't have. Also write it in `docs/requests.md` in your copy.
