# Spec: "Yantra"

The portfolio of Ashirwad Pratap Singh, AI/ML engineer and web designer. This file is the source of truth for the design. If code and spec disagree, fix one of them on purpose.

Look at [concept-sketch.html](concept-sketch.html) before building anything visual. It is a flat sketch of the mood, colours and choreography. The real site is 3D.

## 1. The idea

In Hindi and Sanskrit *yantra* means both machine and instrument, as in Jantar Mantar, the observatory built in New Delhi in 1724. So the site is an observatory that is also a marble machine.

> A star falls at dusk and becomes a red marble. It hops down a staircase that spells ASHIRWAD, rolls through one instrument per project while the night passes, and rises as the sun at dawn.

It joins three ideas, and all three must be felt everywhere:

| Idea | What it gives the site |
|---|---|
| The machine | The red marble, cause and effect, projects as working parts, music made by contact |
| The grains | 17,530 stars, each a real paper. They pour down to form each project and settle as heaps of pigment at dawn |
| The observatory | Monumental buildings, hard shadows that move, one night from dusk to dawn |

**Who it's for:** recruiters with 60 seconds, clients who want a memorable website, and ML engineers who check claims.

**What it must prove:** he can build systems that check their own work, he can explain hard things simply, and he can direct coding agents to make something beautiful.

## 2. Rules of the world

1. **Scrolling is gravity and time.** Down means the marble falls and the night passes. Scrolling up runs it backwards. A "Let it run" button plays the whole night without scrolling.
2. **Red is reserved.** Vermilion appears only on the marble and on things you can press.
3. **No source, no number.** Every number on the site comes from `content/facts.json` and opens to show its source.
4. **One thing to play with** in every station, using mouse, touch or keyboard.
5. **Sound never starts by itself.** "Drop the marble" turns it on. A mute button is always visible and the choice is remembered.
6. **"Read instead" is always visible.** `/read` is a fast plain page with every fact, for busy people, screen readers and old computers.
7. **Real data only.** If a visual shows data, the data comes from `public/data`. Decoration never pretends to be data.

## 3. The stations

`time` runs from 0 (dusk) to 1 (dawn) and sets the sky, the shadows and the musical scale.

| # | slug | time | Instrument | Shows |
|---|---|---|---|---|
| 1 | `opening` | 0.00–0.12 | Staircase of eight letters | Who he is |
| 2 | `indence` | 0.12–0.42 | Stepped well, seven levels | Indence (the main piece, about a third of the site) |
| 3 | `contradiction` | 0.42–0.50 | Twin towers | Research paper on contradictions |
| 4 | `aircraft` | 0.50–0.62 | The great arc | Aircraft defect detection |
| 5 | `drowsiness` | 0.62–0.70 | The broken dial | An honest lesson |
| 6 | `arteniq` | 0.70–0.80 | Sundial with 24 marks | Client website |
| 7 | `skills` | 0.80–0.92 | Astrolabe and year scale | Skills and certificates |
| 8 | `contact` | 0.92–1.00 | The fork | Hire him |

Every station has the same three layers of words, so people can stop at any depth:
1. **One line:** what it is, in words anyone understands.
2. **How and why:** two or three sentences.
3. **Evidence:** the numbers, each with its source.

### 3.1 Opening

- Eight monumental steps spell ASHIRWAD, one letter each, with small lit doorways for scale. Behind them the sky of 17,530 papers, and in the distance the great arc.
- Headline: **I build instruments.**
- Under it: "AI/ML engineer and web designer. Final-year B.Tech at Bennett University, open to roles and website projects."
- Buttons: **Drop the marble**, **Read instead**. Links: Resume, GitHub, LinkedIn.
- A star falls, becomes the marble, and hops down the letters. Each step dips and plays its note.
- Hands on: press any letter to play it. Point at any star to read the paper's title, and open it on PubMed Central.

### 3.2 Indence, the stepped well

One line: "Indence answers cancer-treatment questions, and checks every sentence against the study it came from."

The marble becomes the visitor's question and goes down a stepped well, one level per stage. First the visitor picks one of four real questions (`public/data/indence-runs.json`):

| Question | What happens |
|---|---|
| Is trastuzumab deruxtecan effective in patients with HER2-positive breast cancer? | Goes all the way down and is answered |
| Is zorvatinib effective in HER2-positive metastatic breast cancer? | The drug is made up. Stopped, because no paper mentions it |
| A question with a patient's name and hospital number (masked) | Stopped at the door. Nothing leaves the computer |
| Give me a recipe for paneer butter masala | Turned away politely |

| Level | What the visitor sees | How it works | Why he built it that way |
|---|---|---|---|
| 1 Gate | A heavy door. Private details stop here | Pattern rules for names, IDs, phones, dates of birth, run on the laptop | Private data must be blocked before any AI is called. Both comparison systems sent all 6 such questions out |
| 2 Understand | Words lift off and become tiles: disease, biomarker, setting | Rules, no AI | A trial on the wrong patients looks just as relevant to a search engine |
| 3 Retrieve | Two beams light up the stars: one by meaning, one by exact word. Their picks merge | BGE-M3 gives both kinds of search; ranks are fused (RRF); Qdrant holds 412,846 passages | Meaning finds paraphrases, exact words find drug names |
| 4 Rank | 50 passages. 16 drop out because they study other patients, and the very first search result is one of them. 34 are read closely. 7 are chosen | Rules compare each study's patients with the question. Then a second model reads question and passage together | Most of the 16 are about HER2-low cancer, a different group: easy to confuse and dangerous to mix up |
| 5 Appraise | Grains draw a forest plot | Effect sizes copied word for word, then checked for disagreement | The AI never writes these numbers |
| 6 Write | Claims are carved, each with its passage number | Gemini, allowed to cite only what it was given | It can't invent a reference |
| 7 Verify | Each claim sits on a scale against its source. Contradicted ones fall through the floor | A separate model scores supported, contradicted or not established | An unverified answer is withheld |

At the bottom is water. A verified answer appears as a reflection of the stars it came from. A refusal leaves the water dark, and the music stops for a moment.

**Two stories that show how he works** (small side doors in the well):
- *The search that was only half on* (level 3). His "two-way" search was secretly one-way: a number-format mismatch made the exact-word side return nothing, and a library hid the error. The log line `Sparse terms: 0` gave it away. The visitor switches the word search off and hears one voice of the chord disappear.
- *The test that caught its author* (level 4). His own benchmark showed the ranking was burying good papers. The visitor flips between before and after for all 119 questions (`indence-ranks.json`).

**Ending:** the scoreboard against two other systems (40 questions, `indence-safety.json`), then where the research goes next: a study with clinicians, sensitivity of the refusal thresholds, full eligibility criteria. Always show: **"Research prototype. Not a medical device and not clinically validated."**

**Tech strip**, each with one line on what it does and why: Next.js, FastAPI, BGE-M3, bge-reranker-v2-m3, Qdrant, SQLite (PostgreSQL-ready), Gemini, Gemini Decision 1, PyTorch, Docker.

**Credit:** "Designed and built by Ashirwad Pratap Singh."

### 3.3 Contradiction, the twin towers

Two towers built as complements: what is open in one is solid in the other, like the paired instruments (Rama Yantra) at Jantar Mantar. The visitor drops two findings and the marble lands in one of three cups: agree, disagree, unrelated. Course research (CSET431) under Dr. Shakeel Ahmed: PICO extraction, query expansion, FAISS search, NLI classification, GRADE grading, with BioBERT, PubMedBERT and SciBERT.

**Blocked until the paper is in `inbox/research-paper`.** Don't invent results or examples. If it isn't there at build time, ship the station with the description only.

### 3.4 Aircraft, the great arc

One line: "A camera model that looks for damage on aircraft skin."

The marble rolls along the arc and sweeps a blade of light across an aircraft made of grains. Boxes lock on to defects.
- Hands on: drag through the 50 real training rounds (`aircraft.json`). Early rounds see almost nothing, later ones find most defects.
- Honest numbers: best round 42, mAP@50 of 64.6% against his own target of 85%. Show the target as a line on the scale.
- What he learned: only 180 training examples of scratches against 9,592 cracks, and a bigger model (YOLOv9c) did worse at 27.7%.
- The aircraft is our own 3D shape. **Never use the dataset photos:** some carry stock-photo watermarks. Credit the dataset: Innovation Hangar v2, Roboflow Universe, CC BY 4.0.
- Boxes drawn on our 3D aircraft illustrate the idea. Label them "Illustration", because they are not model output.

### 3.5 Drowsiness, the broken dial

One line: "An instrument that always gives the same reading isn't measuring anything."

A dial that should read awake or drowsy from a heartbeat. The visitor sets any pulse, slow or fast, and the needle always says "drowsy". Then the story, in three beats:
1. "91% accurate." The number looks great.
2. 597 grains, one per test. 546 drowsy, 51 awake. The model called every one of them drowsy. Always guessing "drowsy" also scores 91%.
3. "What I'd do now": balance the classes, keep each person in either training or testing, and report balanced accuracy (it was 50%, a coin toss).

Say plainly that the labels came from sleep stages, not from driving. Tone: calm and a little amused at himself, never defensive. Tell it only from `drowsiness.json`.

### 3.6 Arteniq, the sundial with 24 marks

One line: "A website for a film-editing studio, built around the 24 decisions an editor makes every second."

A sundial with 24 marks, one per film frame. The shadow sweeps across and each mark shows a frame of the live site.
- Hands on: turn the shadow to scrub through a screen recording. Button: open arteniqcreative.com.
- This station speaks to clients: the brief, the idea, what he made, the result.
- Colours come from Arteniq itself: white, black, crimson `#6D001A`.

### 3.7 Skills and certificates, the astrolabe and the year scale

- A brass astrolabe with three rings: languages, AI, engineering. Turning a ring points at the projects that used that skill. It is built from each station's `skills` list, so new projects update it automatically. No percentage bars.
- Certificates are brass marks on a curved year scale. The shadow passes over them in date order. Each opens its Coursera verify link (`content/certificates.json`, 13 in all). The 7 marked `featured` are large marks; the rest are small ones.

### 3.8 Contact, the fork

The last ramp tips left or right: **I'm hiring** or **I need a website**. Each side shows the right words, email, and links. Then the marble rises as the sun, the grains settle as five heaps of pigment, and the page offers "Run it again". Never show a phone number.

## 4. Look

**The feeling:** a printed travel poster you can walk into.

- Flat colour. Three tones per shape (top, left, right), taken from the palette, not from realistic lighting. This also keeps it fast.
- One light, one hard shadow, moving with `time` like a sundial.
- The sky is five flat bands, never a smooth gradient.
- The marble is the only shiny object in the world.
- Long lens, almost flat perspective. Buildings are huge and doorways are tiny.
- Grains are the only texture: pale at night, strong pigment colours at dawn.

**Never:** glow, bloom, glass panels, gradient text, lens dirt, film grain, chromatic aberration, all-caps labels, small labels above every heading, identical rounded cards, purple-blue gradients, dark void with a glowing centrepiece.

| Name | Hex | Used for |
|---|---|---|
| Vermilion | `#E5372A` | The marble, things you can press |
| Deep vermilion | `#C4281C` | Small buttons and small red text |
| Cobalt | `#1D3FBF` | Buildings, links on light ground |
| Bone | `#F8F5EE` | Buildings, text on dark ground |
| Plum | `#5B2A58` | Buildings, text on light ground |
| Mint | `#8FD0B5` | Buildings |
| Brick | `#C2472F` | Buildings |
| Marigold | `#F7B32B` | Lit doorways, accents |
| Sandstone | `#EDC7A8` | Scales, arcs, tracks |
| Night ink | `#121740` | Shadows at night, darkest text |

| Sky, top to bottom | |
|---|---|
| Dusk | `#3B3A8C` `#8A3F7E` `#D9566B` `#F2884B` `#F7B32B` |
| Night | `#121740` `#181F50` `#20275C` `#2A3068` `#3A3D78` |
| Dawn | `#C6D1E6` `#D6DDEB` `#E4E8EF` `#F5E0D8` `#F9CDB2` |

| Grains, five families | |
|---|---|
| Night | `#F3E3C3` `#C4D2FF` `#FFB9CB` `#FFD894` `#B2EAD2` |
| Dawn | `#2B22C9` `#1D3FBF` `#E24B7C` `#EE9A12` `#157A60` |

Text must pass WCAG AA against whatever is behind it at every time of night. Vermilion on bone has a contrast of 3.9, enough for large bold text only. Use deep vermilion (5.3) for anything small.

**Type:** Anek Latin (variable width and weight) for everything. STIX Two Text only for words quoted from papers, so a quote always looks like a quote. Body text at least 17px, lines under 70 characters.

**Navigation:** a curved measuring scale down the right edge (bottom on phones) with one mark per station. The marble on it shows where you are. Click a mark to jump.

**Phone:** the same world framed upright. Buildings stack, the marble falls further, nothing is cut.

## 5. Motion

- Things move because something touched them: the marble, the visitor or the light. No fade-and-slide-up on scroll.
- The marble has weight: it squashes nothing, rolls without slipping, and slows on climbs. Its path is a curve, not a physics simulation, so it always works and can run backwards.
- Grains travel in streams, each with a slightly different delay, and never teleport.
- Camera moves are slow and continuous. Never cut, never shake.

## 6. Sound

Three layers, one from each idea:

| Layer | Source | How it behaves |
|---|---|---|
| Notes | The marble touching stone, brass and wood | One note per contact, pitched to the current scale |
| Air | The grains | Granular synth: speed sets density, height sets pitch, position sets left or right |
| Room | The buildings | Each station has its own echo. Crickets at night, birds at dawn |

- **Theme tune, his name:** A4 E♭5 B4 D5, then D4 E4 A4 D5. A, S and H are real note names in German (S is E♭, H is B), the trick behind Schumann's ASCH and Shostakovich's DSCH. E♭ against D is the flat second that Hindustani music ties to dusk and dawn. The theme keeps its own notes whatever the scale. If it sounds harsh in practice, soften the voicing before changing the notes, and ask Ashirwad.
- **Scales:** dusk D E♭ F♯ G♯ A B C♯ (as in Puriya Kalyan), night D F G B♭ C (as in Malkauns), dawn D E♭ F♯ G A B C (as in Ahir Bhairav). These borrow the notes. Don't claim the site performs a raga.
- **Meaning:** supported claims resolve to D. Contradicted claims clash, E♭ against D. A refusal is silence for one full bar.
- **Restraint:** no sound for scrolling itself, hovering or page load. Interface sounds only for deliberate presses.
- **Levels:** true peak under −1 dBFS, and quiet enough to leave on in an office.
- **Tools:** the `earshot` skill for notes, mechanisms and measuring. The `real-sound` skill for licensed recordings (keep a credits list). They measure; Ashirwad judges by ear.

## 7. Engineering

Next.js 16 (App Router), React 19, TypeScript, three.js with React Three Fiber on **WebGL 2**, GSAP, Lenis, Web Audio with an AudioWorklet, Zod, Playwright, hosted on Vercel.

```
content/facts.json              every number and its source
content/certificates.json       names, dates, verify links
content/stations/<slug>/        words and claims (MDX)
public/data/                    exported data, see its README
scripts/                        data exporters and checks
src/engine/                     marble, grains, sky, camera, quality levels
src/audio/                      engine, grain worklet, score, rooms
src/ui/                         navigation, source chips, buttons
src/stations/<slug>/            3D scene, path, formation, notes
src/app/read/                   the plain page
```

**The station contract.** New projects plug in by following this. Nothing outside a station's folders may need editing to add one.

```ts
// src/stations/<slug>/station.ts: plain data, so the words can load before the 3D does
export interface Station {
  slug: string; order: number; title: string; oneLine: string;
  time: [number, number];      // start and end, 0 dusk to 1 dawn
  path: V3[];                  // the marble's track, inlet to outlet, as [x, y, z]
  pace?: number[];             // when it passes each point, so it can be slow at the top and fast below
  camera: CameraKey[];         // where to look from, and how much of the world must fit
  formation: string;           // baked grain positions, same count and order as papers.bin
  notes: NoteEvent[];          // where along the path the marble touches something
  room: "open" | "well" | "tower" | "hall";
  skills: string[];            // feeds the astrolabe
  claims: Claim[];             // { text, factId }: an unknown factId fails the build
  poster: string;
  tall?: Partial<Station>;     // what changes on a phone
}
// Beside it: Scene.tsx (the 3D), Words.tsx (the words in beats), formation.mjs (where the grains go)
```

The full version, with every field explained, is `src/engine/contract.ts`.

**Ready-made instruments for future projects:** `well` (a pipeline), `towers` (a comparison), `arc` (a detector or scanner), `dial` (a website or video), `bowl` (a dataset). The `/add-project` skill asks a few questions, picks one, creates the folders, bakes the formation from an image, SVG or GLB, fits the track, and runs the checks.

**Grains:** one draw call. The vertex shader blends between two baked formations with a per-grain delay, so no GPU compute is needed. Papers are stored in shuffled order, so a phone can draw only the first few thousand and still show the full shape. Colour comes from the paper's topic.

**Speed**
- Words and layout arrive first as plain HTML. The 3D loads after, over a poster image.
- Three quality levels chosen at start and lowered automatically if frames drop. Lower resolution first, shadows second, grain count last.
- Only the current station and its neighbours are loaded.
- No React state changes inside the frame loop.

**Fallbacks:** without WebGL, posters and text. With reduced motion, no camera travel: stations fade between still frames and every hands-on control still works. Without sound, nothing essential is lost.

## 8. Words

Plain, short, specific. Written so a recruiter with no ML background understands it, and an ML engineer finds nothing wrong with it. Explain any technical word in the same sentence. No hype words, no "passionate", no exclamation marks. Sentence case. Buttons say what they do.

## 9. Done means

Run these before saying anything is finished, and show the evidence:

- [ ] Screenshots at 390, 768, 1440 and 2560 pixels wide, with no browser errors
- [ ] 60 frames a second on a normal laptop, at least 30 on a mid-range phone (test with 4x CPU slowdown)
- [ ] First screen readable within 2.5 seconds on simulated mobile data, before the 3D arrives
- [ ] Works by keyboard only, with reduced motion, without sound, without WebGL
- [ ] `npm run check:claims` passes: every number shown matches a fact with a source
- [ ] No red on anything that can't be pressed
- [ ] Lighthouse on `/read`: 95 or more in every category. On the home page: accessibility and SEO 95 or more
- [ ] The five-person test: after 60 seconds, can they say what he does and what Indence is?

Awwwards judges score design 40%, usability 30%, creativity 20% and content 10%. Speed, clarity and phones count for more than one more effect.
