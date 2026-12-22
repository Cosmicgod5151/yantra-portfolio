# Step 4: the other stations

One builder per station: contact, arteniq, aircraft, drowsiness, skills, contradiction. Then a separate reviewer per station, two rounds at most. Read `common.md` first, then this page, then your station's part at the bottom, then its part of spec section 3 word for word.

## What a station must do
- **One idea, seen in one second.** A visitor who reads nothing should still get the point from what the instrument does.
- **Three depths of words** (spec section 3): one line anyone understands; two or three sentences of how and why; the evidence with sources.
- **One thing to play with**, by mouse, touch and keyboard. Prefer real inputs (a range slider, radio buttons, buttons) styled to belong, so they work everywhere. `Hotspot` puts a real button on a 3D thing.
- **The marble causes things.** It lands, rolls, tips, presses. Nothing moves by itself.
- It belongs to its time of night (`time` in the spec's table): sky, light, tones and scale come from the engine.
- It looks like part of the same world as the opening: same shapes, paints, doors, slits, thickness of walls. Study `src/stations/opening/letters.ts` (the vocabulary) and the pictures of the opening your task names before you design. The quality bar is the opening: a poster you could print.

## Your files
Only `src/stations/<slug>/` and `content/stations/<slug>/`. Nobody edits the engine, shared UI or another station: write what you need in `docs/requests.md` in your copy, and work around it. `content/stations/<slug>/read.mdx`, the short plain version for `/read`, already exists: take your facts and tone from it, reuse its sentences where they fit, and keep the two in agreement. The Read page is the plain programme; your station is the show, so say less.

## Fitting into the night
See "Joins" in `docs/briefs/joins.md`. In short: the marble arrives at your `path[0]` rolling to the right on a sandstone channel, and leaves the same way. Keep your buildings away from both ends so your neighbours never stand in your picture.
To work on your station alone, `shoot` and the browser can jump to it: `--at <slug>:0.5`. In your copy the neighbours are whatever is on `main` at the start.

## A head start
`src/instruments` holds five plain, ready-made instruments (well, towers, arc, dial, bowl) for quick future projects, with a good way in and way out. Pictures: `.claude/worktrees/instruments/shots/instruments.jpg` in the main folder. Use its `Setting`, `WAY_IN` and `OUT` or copy from it freely, but your own instrument must go far beyond it.

## Phones
`tall` in `station.ts` can change path, camera and notes for tall screens. Words sit at the bottom, the instrument in the upper half. Compose for it; don't crop.

## Sound
Notes come from `notes` (use `Track.touch` and `Track.land`; `step` follows the scale of the hour). For things pressed by hand use `touch({ voice, step })` or `clip(name)` from `@/audio`. Few and gentle. Never sound for scrolling, hovering or loading.

## Without the extras
With reduced motion your station is one still picture per block of words, and the control still works. Without WebGL the poster and the words must be enough, and the control should either still make sense with words and numbers alone or be hidden (`needs-3d`). Set `posterAt` to your best moment.

## Limits
Under 70 draw calls and 150,000 triangles in your busiest picture. Formation files are made by your `formation.mjs`.

## Work like this
Rough boxes first, three compositions, pick one on purpose. Then rounds: pictures, open them at full size, name the three weakest things, fix them. Check at `<slug>:0.1`, `0.3`, `0.5`, `0.7`, `0.9` on laptop and phone, forwards and backwards.

## Send back
As in `common.md`, plus: contact sheet of those ten pictures (`--name <slug>`), one picture of the control in use, the list of facts and data files used, and what you put in `docs/requests.md`.

---

## contact: the fork (0.92 to 1.00, full dawn)
The end must make someone write to him. The last ramp has a point like a railway switch. **I'm hiring** tips it left, **I need a website** tips it right: two big real buttons (radio group), and the ramp visibly tips. Each side has its own words:
- *Hiring:* AI/ML engineer, open to roles, final-year B.Tech, finishing in the year given in `content/profile.json`, in Noida, India. What to send him. Email button with a sensible subject, LinkedIn, GitHub, resume (`/resume.pdf`).
- *Website:* what he offers in one line, what to put in the first email (what the site is for, by when, examples they like), email button with a subject.
Default is neither: the ramp is level and both choices are equally strong.
Then the ending: the marble leaves the ramp and **rises as the sun**, growing to a flat vermilion disc behind everything, big and calm like the sketch's last picture. The grains fall one last time and settle as **five heaps of pigment**, one per colour family, each heap's size true to the number of papers in it. Final line, final chord on D, "Run it again" (goes to the start and runs), "Read instead". Never a phone number. Use the email in `content/profile.json`.
Say who made it: "Designed by Ashirwad Pratap Singh. Built with Claude Code." A line on the 17,530 papers and where they come from (PubMed Central) belongs here too.
Everything after your station is the end of the page, so nothing may come after the final picture.

## arteniq: the sundial with 24 marks (0.70 to 0.80, last of the night, first light)
One line: "A website for a film-editing studio, built around the 24 decisions an editor makes every second." A great sundial with 24 marks, one per film frame. The shadow of its gnomon sweeps round, and each mark it touches shows a frame of the live site on a big flat screen in the scene (a texture on a slab, or HTML pinned to it, whichever is sharper).
- Capture the frames yourself from https://arteniqcreative.com with `scripts/lib/browser.mjs` (public pages only, no signing in, no forms). A scripted scroll through the site at 1280x800, then pick 24 good moments. **Skip every section that shows "[ADD REAL FIGURE]" or a sample testimonial**, and skip anything with people's personal details. Save as `public/stations/arteniq/00.webp` to `23.webp`, under 40 KB each if you can, loaded only when the station is near.
- **Hands on:** a slider that turns the shadow and scrubs the frames. Button: "Open arteniqcreative.com".
- This is the station for clients: the brief, the idea, what he made. Claim **no results** and quote nobody. Describe only what you can see on the site and what the spec says. The number 24 is the fact `arteniq.frames`: the site's first screen says "Twenty-four decisions a second" and "24 FPS". Its contact links hold the studio's phone number: never copy that, and leave the contact section out of the frames.
- Arteniq's own colours are white, black and crimson `#6D001A`: they belong inside the frames, not on our buildings. Crimson must never look like something to press.
- The site is offline until launch, so no permission is needed tonight, but write in `docs/requests.md` that the client's OK is still to come (it is in `inbox/BEFORE-LAUNCH.md`).

## aircraft: the great arc (0.50 to 0.62, deep night)
One line: "A camera model that looks for damage on aircraft skin." The grains form an aircraft, our own 3D shape, big and recognisable at once, seen from slightly above. The marble rolls along a monumental measuring arc and a flat blade of light sweeps the aircraft as it goes; boxes lock on to defects.
- **Hands on:** drag through the 50 real training rounds (`aircraft.json`). The marble's place on the arc is the real score (mAP@50) of that round; the target of 85% is a mark on the arc it never reaches. When the visitor isn't dragging, the marble's own roll plays the rounds.
- The boxes: put 100 defect spots on the aircraft by hand, and box as many as the round's `recall` says; add false alarms in the share its `precision` says. Label it "Illustration": the spots are ours, only the shares are real. Explain precision and recall in plain words where they appear.
- What he learned, as a picture: two heaps, one grain per training example, 9,592 cracks beside 180 scratches. The bigger model (YOLOv9c) did worse: its mark on the arc is at 27.7%.
- **Honest:** the best round is 42 at 64.6%, under his own target. Say it straight. Credit the dataset: Innovation Hangar v2, Roboflow Universe, CC BY 4.0, with its link. Never show or open the dataset photos.

## drowsiness: the broken dial (0.62 to 0.70, deep night)
One line: "An instrument that always gives the same reading isn't measuring anything." The most human moment of the site: calm, a little amused at himself, never defensive.
- A big beautiful dial that should read from awake to drowsy. A heartbeat drawn by the grains. **Hands on:** set any pulse from slow to fast; the line changes, the needle shivers, tries, and always comes back to "drowsy". Let people discover it before the words explain it.
- Then three beats (spec 3.5). The second is the picture to remember: 597 pieces, one per test, 546 drowsy and 51 awake, and the model calls every one drowsy. Always guessing "drowsy" scores the same 91%.
- "What I'd do now", three plain steps with one line each on why. Balanced accuracy was 50%, a coin toss: explain it in the sentence.
- Say plainly that the labels came from sleep stages, not from driving. Tell it only from `drowsiness.json`.

## skills: the astrolabe and the year scale (0.80 to 0.92, sunrise)
- A great brass-coloured astrolabe with three rings: languages, AI, engineering. **Hands on:** turn a ring (buttons, arrow keys and dragging) and its pointer picks a skill and points at the projects that used it. Build it from the `skills` lists of all stations (import the generated list `@/stations/generated/data`) and `content/profile.json`: a new project must update it by itself. Skills with no project here are still shown, plainly. No percentage bars, no "levels".
- Below it, a curved year scale with the 13 certificates (`content/certificates.json`) as marks, in date order as the shadow passes over them. The 7 featured ones are large. Each is a real link to its Coursera page (opens in a new tab), with course, issuer and month readable on focus and hover, and always readable on a phone.
- The light is the show here: the sun is about to rise, shadows are long, and the grains thin out.

## contradiction: the twin towers (0.42 to 0.50, night)
Two towers built as complements, like the Rama Yantra: what is open in one is solid in the other, sector by sector. Together they'd make one whole drum.
- **The paper isn't here** (`inbox/research-paper` is empty), so describe the project from the spec only: no results, no invented findings or examples.
- **Hands on,** labelled "Illustration": each tower carries a big pointer. The visitor sets each to "it helps", "it doesn't help" or "about something else" and the marble drops into one of three cups: agree, disagree, unrelated. That is the whole idea of the research without inventing a single study.
- How it works, in plain words: read who was studied, what was tried, against what, and what was measured (PICO); widen the search with related words; find similar findings quickly (FAISS); let a language model trained on medical text (BioBERT, PubMedBERT, SciBERT) say whether two findings agree, disagree or are unrelated (natural language inference); and weigh how much to trust them (GRADE).
- Say it is course research (CSET431) under Dr. Shakeel Ahmed.
