# Step 3: Indence, the stepped well

The main piece of the site: progress 0.12 to 0.42, about a third of the whole night. If a recruiter remembers one thing, it is this: *he built an AI that checks every sentence against the study it came from, and says no when it should.*

Read spec section 3.2 word for word. This brief adds what the data really says and how the story works. Then read `docs/briefs/joins.md`: it says how your station meets the world, and the one viewpoint everything shares. The chosen look is in `src/stations/opening` (letters.ts shows the vocabulary: stoops, doorsteps, slits, side doors, lit windows) and in the pictures your task names. The well must look built by the same people.

## The place
A stepped well, like Chand Baori: seven landings going down, joined by flights of steps that zigzag left and right, tiny lit doorways, water at the bottom. Seen through a long lens as a stage set you look into, so each level reads as one clear picture. It is cut into the cliff at the right end of the first terrace and open towards us, like a doll's house or a section drawing, so we look straight in while the camera sinks past the levels. The marble comes in at `[0, 0, 0]`, rolling right along a channel; the first terrace's floor is 2.9 below that point and its cliff edge is at x = 2.6 (its side runs from about z = -18 to 94 there). It hops down the steps (each step a soft note) and rolls along each landing to that level's instrument. Night falls on the way down. The sky above gets smaller, the walls get taller. On a phone the well is narrower and deeper, one level per screen.

Seven levels, seven different instruments, one family of shapes. Each must be understood from its shape alone, before reading: a door that shuts, tiles in slots, two beams, a shelf that drops things, a drawing on the wall, a carved tablet, a pair of scales.

## The visitor picks a question
Before level 1, four real questions as a radio group (real inputs, arrow keys work, the first is chosen at the start). The words come from `public/data/indence-runs.json`; show them in full. The marble carries the question down.
- **Answered** (trastuzumab deruxtecan): all seven levels, then the water fills with the stars it came from.
- **Patient details** (gate `phi`): the door on level 1 shuts. Nothing leaves the computer.
- **Paneer butter masala** (gate `out_of_scope`): turned away politely at level 2, before any AI is called.
- **Zorvatinib** (gate `unknown_entity`): goes through the search, and is stopped on level 3 because no paper found mentions the drug.

Scrolling is gravity, so the marble never gets stuck: when a question is refused, its tile stays behind at that level with the reason (the data's own `reason`, shortened if you must, never changed in meaning), the music stops for one bar (`hush` in `src/audio`), and the marble goes on down past instruments that stay unlit. The words of each level still explain how it works. The water stays dark. The visitor can go back up and pick another question at any time, and there is a plain "Try another question" button after a refusal.

## The seven levels
For each: one line anyone understands, two or three sentences on how and why (the spec's table has them), and the evidence. Say it like a person.

| Level | Show, from real data | Traps |
|---|---|---|
| 1 Gate | A heavy door. For the patient question, name and hospital number are masked in the data; keep them masked | It runs on the laptop, by pattern rules. No AI |
| 2 Understand | The question's words lift off and drop into slots: treatment, disease, biomarker. Rules, no AI | Only slots you can fill from the question itself |
| 3 Retrieve | The grains form the real map of 17,530 papers (`papers.cloud`). Two beams: one lights the papers found by meaning (`meaningRank`), one by exact word (`wordRank`). Use `setMarks` from `src/engine/marks.ts` with each candidate's `grain`. Then they merge | The 50 candidates are **passages** from 35 different papers. The fused score is 1/(60+rank) from each list, added up: it matches all 50 recorded scores |
| 4 Rank | 50 pieces on a shelf in fused order. 16 with `rightPatients: false` drop out, and number one is among them. The other 34 are read closely (`relevance`) and 7 are chosen | 12 of the 16 have "HER2-low" in the title. Say "most". Chosen ones are not simply the 7 highest `relevance` values: other rules also apply, so don't claim they are |
| 5 Appraise | Grains draw a forest plot from the 25 real effect sizes in `indence-claims.json` → `passages` (`est`, `lo`, `hi`, line at 1) | These come from the checker's test set, **not** from this question. Say so on the plot. HR below 1 favours the treatment; explain "hazard ratio" in the same sentence |
| 6 Write | The recorded run's three claims, carved, each with its passage number | `cites` counts from 0: cite 29 is `candidates[29]`, whose `fusedRank` is 30. Show the fused rank, link the paper by `pmcid`. The AI wrote these claims: they are not quotes, so no STIX |
| 7 Verify | A pair of scales. The three claims were all verified. **Hands on:** the visitor weighs test claims from `indence-claims.json` (true ones, changed numbers, swapped digits, flipped meaning, never reported) and sees the checker's verdict and how sure it was. Contradicted ones fall through the floor | The checker got 117 of 119 right: show the two it missed too. Use the facts `indence.checker.*` for the totals |

**Bottom.** Water. A verified answer appears as a reflection of the stars it came from (the 7 chosen papers' grains). Supported claims resolve to D; a contradicted one clashes, E flat against D, softly.

## Two side doors
Small doors in the wall that open a short story, without leaving the well. Use real buttons; Escape and a close button bring you back. They must work by keyboard and on a phone.
- **The search that was only half on** (level 3). A switch turns the word search off: its beam goes out, its papers go dark, and one of the two voices of the chord disappears. The story: a number-format mismatch made the exact-word side return nothing, a library hid the error, and one log line gave it away: `Sparse terms: 0`. (That line goes in the claims check's allowed list if needed: ask in `docs/requests.md`.)
- **The test that caught its author** (level 4). All 119 test questions as pieces, placed by where the right paper landed. A switch flips between before and after (`fullBefore`, `fullAfter` in `indence-ranks.json`). 80 of 119 in the top ten before, 106 after; 68 got better, 4 got worse. His own benchmark showed that his ranking was burying good papers. Show the ones that got worse too.

## The ending
- The scoreboard: 40 questions, three systems (`indence-safety.json`). 20 should be answered (12 plain, 8 with a trap about the patient group), 20 should be refused (8 made-up drugs, 6 off-topic, 6 with patient details). Show every question as a piece, honestly, including the two answerable ones Indence refused. The point: all three share the same AI writer; the checks around it make the difference.
- Where it goes next: a study with clinicians, how sensitive the refusal thresholds are, full eligibility criteria.
- The tech strip: each tool with one line on what it does and why (list in the spec).
- "Designed and built by Ashirwad Pratap Singh." and, always visible with it, "Research prototype. Not a medical device and not clinically validated."

## Engine pieces made for you
- `Track` (fall, hop, roll) for the path, `Building` and `Mason` for the well, `Pieces` for many small things in one draw call (passages, questions, claims), `setMarks`/`showMarks` for papers among the grains, `Pin` for HTML labels on 3D things, `Hotspot` for real buttons on 3D things, `signal` for values the page and the 3D share, `touch`, `clip` and `hush` in `src/audio`.
- `formation.mjs` may return several formations: `{ map, plot, water }`, timed by `formations` in `station.ts`. Keep about a quarter of the grains in the sky (`w = 1`) when the sky shows.
- Everything that depends on progress reads `world.place.u`. Things that answer a press may ease with `world.clock`; with `world.still` they must be in their final state.

## Rules of thumb
- One idea per screen. If a level needs more than about 70 words at once, cut or fold it.
- The scene stays under 90 draw calls and 200,000 triangles in the busiest place.
- Words go where your picture leaves calm room: on a wall of the well, on the dark ground, or on a `.slab` (a block of stone, `src/app/globals.css`). They stand still while the marble works, and light and shadow bring them in and out by themselves.
- The well leaves through a channel at its foot, onto the plain: last path point at the right edge of your own ground.
- Test every question, forwards and backwards, on a laptop and a phone, with the keyboard only, and with reduced motion.

## Done means
All four questions play from top to bottom, all seven levels and both side doors work with mouse, touch and keyboard, every number matches `public/data`, and it is beautiful at every level. Send back pictures of each level for the answered question on laptop and phone, one picture per refusal, both side doors, and the ending.
