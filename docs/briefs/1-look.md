# Step 1: the look

Three agents each build their own take on the opening. Two fresh judges compare the pictures with the spec and the sketch. The best take becomes the site; good parts of the others are borrowed.

**The question the judges answer: does it feel like the sketch turned into a place?** A printed travel poster you can walk into.

## What exists
The engine draws five flat sky bands, 17,530 real papers as stars, a toon material with three clean tones per shape and one crisp shadow, a long-lens camera that frames by "what must fit", a builder for architecture (`Mason`) and letter outlines from Anek Latin (`src/engine/letters.ts`). `src/stations/opening` holds a plain stand-in that proves the machine works. **Replace it completely.** You may also change anything about the look elsewhere: tones in `palette.ts`, the shaders, the light's path in `toon.ts`, the sky, the stars, the camera's free areas in `lens.ts`, `globals.css`. Keep the names and the station contract working.

## Build
The opening only, standing still, no scrolling choreography yet:
- **Eight monumental steps that spell ASHIRWAD**, falling from left to right, one letter each. You must be able to read the name at a glance at every size. The marble will hop down them in the next step, so each needs a clear flat landing place on top at least 2 units wide.
- **Scale.** Doorways about 1 unit wide in walls 15 to 30 units high. Small stairs, slits, ledges and thresholds. The doorways light up at night as flat marigold, no glow.
- **The great arc** further off to the right: a monumental sandstone half-ring with measuring marks, where the marble will roll next.
- **The sky** of papers behind it all. Star clusters should read as stars, not noise, and never fight the words.
- **The marble** at rest somewhere sensible, or as the falling star with its short trail.
- **Words as real HTML over the scene:** the headline "I build instruments.", the line under it (spec 3.1), the buttons "Drop the marble" and "Read instead", links Resume, GitHub, LinkedIn. They don't have to work yet, except the links. Leave a place for the curved scale down the right edge (bottom on phones) and for a sound button and "Read instead" that are always visible; a first static version is welcome.
- **Phone:** the same world framed upright. Buildings stack (for example ASHI above RWAD, on two terraces), the marble falls further, nothing is cut. It must look composed for the phone, not cropped.

## What decides it
1. Three clean tones per shape, chosen like a poster artist, not darkened by a formula.
2. One crisp shadow that says where the light is. Long and theatrical at dusk, on the other side at dawn.
3. Tiny doors, huge walls.
4. The words and the scene are one composition. Contrast passes WCAG AA at dusk, night and dawn (4.5, or 3 for large bold text).
5. Night and dawn are as good as dusk.
6. Under 60 draw calls and 150,000 triangles.

## How to work
Look at the sketch pictures first. Sketch two or three compositions quickly as rough boxes, take pictures, pick one on purpose. Build it. Then at least three rounds of: take the pictures, name the three weakest things, fix them. Spend your time where the eye goes first. Take things out rather than letting them look cheap.

## The three directions
**Take A, "The stage set".** Keep the sketch's calm front view and give it depth: the camera almost straight on, broad flat walls with great letters set into them, layers of buildings like scenery flats, sharp silhouettes against the bands. Graphic, exact, Cassandre. The type can be huge because the picture is so orderly.

**Take B, "The letters are the buildings".** Every letter is itself a building with its own character: A a gate you could walk through, S a double stair, H two towers and a bridge, I a column, R an arch and a buttress, W a folded wall, D a half drum. A three-quarter view so the tops, fronts and sides all show. Draw the letterforms yourself, as an architect would, as long as the name reads instantly.

**Take C, "One monument".** A single colossal stepped instrument, like the Samrat Yantra in Jaipur or the one in New Delhi. The eight letters are cut right through it: the sky shows through them, low light throws letter-shaped light on the ground, and at night they are lit from inside in flat marigold. One bold colour with three tones for the monument, the rest of the palette in small buildings around its feet.

## Send back
As in `common.md`, plus the six pictures the judges will see, taken with exactly this command (they must be the final state):
`node scripts/shoot.mjs --port <port> --at opening:0@0,opening:0@0.5,opening:0@1 --size laptop,phone --name final --out shots`
and one more at `--size wide`. If your camera or marble needs another spot than `opening:0`, say so and use it for all six.
