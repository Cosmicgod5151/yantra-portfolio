# How to build this with Claude Code

Two ways to build: step by step with your notes (below), or [overnight in one go](#overnight-one-prompt).

Open a **new session** in the `Portfolio` folder for each prompt. Paste one, look at the result, give notes until you love it, commit, then move on.

| Prompt | You get | You decide |
|---|---|---|
| 1 | The opening scene, standing still, at three times of day | Is this the look? |
| 2 | The marble runs, with sound | Does it feel and sound right? |
| 3 | Indence and the Read page | **Good enough to send to recruiters** |
| 4 | All other stations | Notes per station |
| 5 | The full score | Your ears decide |
| 6 | A ranked list of problems | What to fix |
| 7 | A private preview, then launch | When to publish |

## Prompt 1: the look

```
Read CLAUDE.md and docs/SPEC.md, and open docs/concept-sketch.html to see the mood.
Set up the website in this folder without changing the files already here.
Build only the opening scene in real 3D, with no scrolling yet: the letter staircase, the sky of
17,530 real papers from public/data, and the great arc, at dusk, night and dawn. Follow section 4
of the spec exactly.
Show me each time of day at 1440x900 and 390x844. Name the three weakest things you see, fix
them, then stop and wait for my notes.
```

## Prompt 2: the marble and the sound

```
Read CLAUDE.md and docs/SPEC.md. Build the opening from start to finish: the star falls, becomes
the marble, hops down my name and rolls into the arc. "Drop the marble" starts it and turns sound
on. Scrolling moves the marble forwards and backwards with no sound glitches. Use the earshot
skill for the notes and mechanisms, and an AudioWorklet for the grain sound.
Then show me: frames of the run, frame rate on high and low quality, and what a visitor gets with
reduced motion, without sound and without WebGL. Stop there. I will judge the sound by ear.
```

## Prompt 3: Indence and the Read page

```
Read CLAUDE.md and docs/SPEC.md. Build the Indence well from section 3.2, using only the real data
in public/data. Every level must say what happens, how it works and why I built it that way, in
words a recruiter with no ML background understands. Build levels 1 and 2, show me, and wait.
After I approve, build levels 3 to 7, the two side stories and the ending. Then build /read:
every fact on the site as a fast plain page, with my resume from inbox/resume-web.pdf.
```

## Prompt 4: all other stations, in parallel

Commit first. Set the permission mode to accept edits, so the agents don't get stuck waiting.

```
ultracode: Read CLAUDE.md and docs/SPEC.md. Build the remaining stations in parallel, one agent
per station: contradiction, aircraft, drowsiness, arteniq, skills, contact. Each agent works only
in its own folders (src/stations/<slug> and content/stations/<slug>) and follows the station
contract in section 7. Nobody edits the engine, shared UI or another station; needed changes go in
docs/requests.md. Then a separate reviewer checks each station against the spec with desktop and
phone screenshots and sends failures back to its builder, two rounds at most.
Finish with one contact sheet of every station and the open requests.
```

Then, in a normal prompt: `Go through docs/requests.md with me, then create the /add-project skill described in section 7 of the spec and test it on a made-up project.`

## Prompt 5: the full score

```
Read section 6 of docs/SPEC.md. Treat the whole run as one piece of music. Record the output of a
full run, measure it with earshot (loudness, peaks, harshness, masking) and fix what the numbers
show. Then give me a short list of moments to judge by ear, with timestamps.
```

## Prompt 6: the critics

```
ultracode: Review the finished site with six independent critics who see only the running site and
docs/SPEC.md: an Awwwards judge (design 40, usability 30, creativity 20, content 10), a recruiter
with 60 seconds, a client who wants a website, an ML engineer checking every number against its
source, an accessibility tester using only a keyboard, and a performance engineer on a slow phone.
Each gives a score, the five worst problems with screenshots, and a fix. Merge duplicates and show
me the ranked list before changing anything.
```

## Prompt 7: launch

```
Prepare the launch: page titles, link preview image, sitemap, error page, analytics without
cookies, and a /making-of page on how I directed Claude Code to build this. Go through
inbox/BEFORE-LAUNCH.md with me. Run every check in section 9 of docs/SPEC.md. Give me a private
preview link first. Do not publish until I say so.
```

## Adding a project later

Once Prompt 4 is done: `/add-project` followed by the folder path of the new project.

## Overnight: one prompt

Builds the whole site alone, following all seven prompts except launch, with `ultracode` at full power. The details are in [OVERNIGHT.md](OVERNIGHT.md).

1. In the app's Settings, open the Code (or Claude Code) page and turn on **Dynamic workflows** if it's there.
2. Open a new session in this folder. Choose model Opus, effort Max, permission mode Auto.
3. Send `/effort ultracode`. Then paste this:

```
/goal ultracode: Build my portfolio website tonight while I sleep. Read CLAUDE.md, docs/SPEC.md, docs/PROMPTS.md and docs/OVERNIGHT.md first, then follow docs/OVERNIGHT.md exactly, step by step, in its order. Use ultracode workflows with as many parallel agents and tokens as you need. I don't care about usage, and it's fine if my limit pauses the run. Don't ask me anything and don't wait for me: decide, write the decision in docs/MORNING.md and keep going. If you were interrupted, read docs/MORNING.md and git log, then continue from the first unfinished step. Commit after every step. Never publish, deploy or push. The goal is met only when docs/MORNING.md marks every step as done, or as skipped with a reason, everything is committed, and your last message shows the real output of npm run build, npm run check:claims and npm run check:site passing. Stop after 200 turns even if it isn't met, and make sure docs/MORNING.md says where you got to.
```

Keep the laptop plugged in, the lid open and the Claude app running. In the morning, open [MORNING.md](MORNING.md). Then go back to prompts 1 and 2 with your own notes on the look and the sound.

## Working well with Claude Code

- **Give notes like a film director.** "Keep the shadows. The arc looks thin, make it feel like stone." One or two changes at a time, with a screenshot.
- **Don't rush prompts 1 and 2.** They set the quality of everything after them.
- **`ultracode` runs many agents at once** and uses far more of your plan, so use it only for prompts 4 and 6. A card asks you to approve the run. If no card appears, type the word `ultracode` yourself instead of pasting it. On a Pro plan, turn on "Dynamic workflows" in settings first. It can't ask you questions while it runs, so settle decisions before you start.
- **Commit after every step you like.** Say "commit this". Then you can always go back.
- **If a fix fails twice, start a new session** and say what you learned. It works better than arguing.
- **Never paste passwords or API keys** into a chat.
