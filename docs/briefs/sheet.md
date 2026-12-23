# One-page sheet for a station builder

Everything you need, in one place. Read this instead of the engine. The shortest complete example of a station's code is `src/instruments/plans.ts` (track, notes, camera) with `src/instruments/instruments.tsx` (buildings, parts that give way). Open other files only when something here isn't enough.

## Rules that never bend
Never ask, never wait: decide and say what you decided. No publishing, pushing, signing in or downloading. Work only in your copy; commit on your branch; stop your server by its process id, never by name.
- **No source, no number.** Numbers in words are `<Fact id="…" />` from `content/facts.json`. A digit drawn straight from `public/data` sits in an element with `data-real="public/data/<file>"`. Illustrations say "Illustration".
- **Vermilion `#E5372A` only on the marble and on things you can press.**
- No glow, bloom, glass, gradients on text, all-caps, small labels above headings, rows of identical rounded cards. No phone number. Nothing says "coming soon".
- Words: first person, plain, short, specific, sentence case. No hype, no exclamation marks, no em dashes. Text at least 17px, lines under 70 characters.
- Sound only for things that are pressed and for what the marble touches.

## The world
x right, y up, z towards us. A doorway is 1 x 2, the marble's radius `RADIUS` 0.95. One viewpoint: **yaw 25, pitch 17**. The light stands behind the buildings, so shadows fall towards us: keep clear ground in front. Your station's zero is `[0, 0, 0]`, where the marble comes in on a sandstone channel. Floor about 20 units lower. Your buildings stand between x = 45 and 12 units before the end. Aim at x = 78.
- **Way in and out:** use `<Setting />` and `WAY_IN`, `OUT` from `src/instruments`, or copy them. The last path point is the right edge of your terrace, 3 units above the floor.
- `<Terrace from to y front />` is the ground. Keep its `back` at the default.

## Building
`<Building make={(m) => …} deps={[…]} position=… />` turns everything you add to the mason `m` into one draw call with three clean tones and the shadow. `at` is the middle of the foot; `turn` is degrees around y.
`m.box({ at, size: [w, h, d], paint })`, `m.slab({ at, shape: [[x, y], …], depth, paint })`, `m.wedge`, `m.stairs({ at, size, steps, paint })`, `m.drum({ at, radius, top?, height, paint })`, `m.dome({ at, radius, paint })`, `m.arc({ at, inner, outer, from, to, depth, paint })` (degrees), `m.door({ at, size: [w, h], paint?: "door" | "ink", facing?, turn? })`, `m.channel({ points, radius, paint })`, `m.aqueduct({ points, radius, ground, paint })`, `m.add(geometry, paint, matrix?)` for any three.js geometry.
Paints: cobalt, bone, plum, mint, brick, marigold, sandstone, ink, line (cut marks), door (lit at night), ground, water, and `cobaltIn` and friends for inside faces lit at night. Monumental shapes, huge walls, tiny doors, a parade of colours.
`<Pieces count shape place={(i, piece) => …} />` draws many small solid things in one call. For things that move, put a `<Building>` in a `<group ref>` and set its position in `useFrame` from `world.place` (`place.u` is 0 to 1 along your station, `place.segment.seconds` its length). Everything is a function of `u` and of what was pressed, so it works backwards. Never set React state per frame.

## The marble
`new Track([0,0,0]).roll(points, { seconds, enter, leave, pull? }).hop(to, height).leap(to, exactSeconds).land({ voice, step, force }, giveWay).touch({ voice, step, force })…done()` gives `path, pace, seconds, notes, rolls`; spread it into the station. voice: stone, brass, wood, glass, bowl (pitched), water, gate, tick. `sink(secondsSince, depth)` is how far a landing gives way: move the thing by the same amount. 12 to 20 seconds in all. It must never pass through stone or hide for long.

## Camera
`camera: [{ at, look, yaw: 25, pitch: 17, fit: [w, h], words: "left" | "right" | "none", horizon }]`. First key at 0.10 or later, last at 0.92 or earlier. `fit` is what must be visible in the part of the screen the words leave free. `horizon` 0.45 to 0.65 (phone 0.3 to 0.45). Let it arrive before the best moment and then stand still. `tall: { camera, … }` for phones.

## Grains
`formation.mjs` exports a function of `{ count, papers, layout, random, normal }` that returns `{ name: Float32Array(count * 4) }`: x, y, z, and w = 1 for "stay a star". Keep about a third as stars. Put `formation: "name"` in station.ts, or `formations: [{ name, from, to }]` for your own timing.

## Words and controls
`Words.tsx` holds `<Beat from to hold className>`: words stand still while the marble is between `from` and `to`, and light sweeps them in and out. Position them with your own `words.css` for wide screens, for phones (`@media (max-aspect-ratio: 4/5)`, words on the calm ground below the picture, 92px free at the bottom) and for a phone on its side (`@media (max-height: 520px) and (min-aspect-ratio: 4/5)`). Text colour `var(--text)`. **Between 0.72 and 0.9 of the night the sky is halfway: put words on a `.slab`** (also `.slab.bone`, `.plum`, `.cobalt`). Mark words on the sky with `data-quiet`. Nothing busy behind words.
Controls are real inputs (range, radio, buttons) styled to belong, working by mouse, touch and keyboard. `.block-button` is the red main button, `.line-button` the quiet one. `<Hotspot station at size label onPress during />` puts a button on a 3D thing, `<Pin station at during>` puts words on one; both stand beside a Beat, not inside it. Share state with a small `signal()` from `src/engine/signal.ts`. `touch({ voice, step, force })` and `clip("latch" | "thud" | "tick" | "gate" | "drop" | "knock")` from `@/audio` play a sound.
With reduced motion there is one still picture per beat and controls still work. Without WebGL the poster and words must be enough; hide a control that means nothing then with class `needs-3d`.

## Look at it
`npx next dev -p <port>` in the background, then `node scripts/shoot.mjs --port <port> --at <slug>:0.1,<slug>:0.3,<slug>:0.5,<slug>:0.7,<slug>:0.9 --size laptop,phone --name try --out shots`. Open the sheet with Read, and single pictures from `shots/try/` when you judge detail. Add `@0.5` for another hour of the night.
Rough boxes first, one look, then the real thing. **Two polish rounds, then stop**: each time name the three weakest things and fix them. Keep pictures few and small, and read files once: usage is short.

## Done means
`npx tsc --noEmit`, `npm run build`, `npm run check:claims` and `npm run check:site -- --no-build --no-fps --port <port>` pass (a legibility failure in the opening is known and not yours), `npm run posters -- <slug> --port <port>` has made your posters, everything is committed, your server is stopped. Send back in under 300 words: what you built, the path of one contact sheet, the checks' last lines, what is weak, and anything you changed outside your folders.
