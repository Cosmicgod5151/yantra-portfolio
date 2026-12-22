# Overnight build

Ashirwad is asleep and asked for this run to go on without him. Build the site from `docs/SPEC.md` so he wakes up to something he wants to show people. This file says how tonight differs from `docs/PROMPTS.md`. Where they disagree, this file wins.

## Ground rules for tonight

1. **Never ask and never wait.** A question would stop the whole night. If something is missing or unclear, choose what fits the spec best, write it under "Decisions" in `docs/MORNING.md`, and go on.
2. **Be the art director.** Where a prompt says "stop and wait for my notes", look at your own screenshots, name the three weakest things, fix them, look once more, then move on.
3. **Finish before you widen.** At the end of every step the site must be complete from dusk to dawn for what exists. The marble's track skips stations that aren't built. Never show "coming soon".
4. **Use as many tokens and agents as make the site better.** He said so plainly: usage doesn't matter tonight, and `ultracode` is welcome. Never cut scope, skip a review or settle for less to save usage. If the limit pauses the run, that's fine: it continues after the reset. If the workflow tool isn't available, run the same work with parallel subagents instead. Use the number of agents the steps name, even if a default size suggests fewer.
5. **Three strikes.** If something fails three times, build the simpler version that works, note it, move on.
6. **Commit after every step**, only when the build and the checks pass. Never leave `main` broken.
7. **Never publish, deploy, push, sign in, contact anyone or spend money.** Don't touch his other project folders. Install npm packages only. Don't download browsers: Edge is installed.

## Keep your place

`docs/MORNING.md` holds the status of every step. Update it as you go. After any pause, interruption or summary of the conversation, read it and `git log`, then continue at the first unfinished step.

## The steps

They follow the seven prompts in `docs/PROMPTS.md`. Read each prompt before its step.

| # | Step | How | Done when |
|---|---|---|---|
| 0 | **Set up** the website here by hand (don't run a project generator, the folder isn't empty) | You | It builds, and `check:claims`, `check:site` and `shoot` exist and run |
| 1 | **The look** (Prompt 1): the opening scene at dusk, night and dawn | `ultracode`: three agents each build their own take. Two fresh judges compare screenshots with the spec and the sketch. Keep the best and borrow the best parts of the others | It feels like the sketch turned into a place, at 1440x900 and 390x844 |
| 2 | **The marble and the sound** (Prompt 2) | You build it, because everything else stands on it. Then one reviewer for motion and one for sound | The fall, eight hops and roll into the arc work by button, by scrolling down and by scrolling up |
| 3 | **Indence and `/read`** (Prompt 3) | `ultracode`: one builder for the whole well, one for `/read` and the resume, one ML reviewer who checks every statement against `public/data` and the spec | All four questions play, all seven levels and both side stories work, and `/read` gives a recruiter everything in 60 seconds |
| 4 | **All other stations, in parallel** (Prompt 4) | `ultracode`: one agent per station: contact, arteniq, aircraft, drowsiness, skills, contradiction. Then a separate reviewer per station with desktop and phone screenshots, two rounds at most. Then work through `docs/requests.md` | Every station meets its part of section 3 of the spec. Merge `contact` first, so the night always ends in dawn. **Tag the commit `first-light`** |
| 5 | **The whole run** | You: joins between stations, the scale navigation, "Let it run", phones, every fallback | One unbroken night from top to bottom |
| 6 | **The full score** (Prompt 5) | Treat the run as one piece of music. Record a full run, measure it with `earshot`, fix what the numbers show, record again | Loudness is even, nothing clips or grates, and there's a list of moments for him to judge, with timestamps |
| 7 | **The critics** (Prompt 6) | `ultracode`: the six independent critics. Nobody can approve the list tonight, so fix every serious problem and the top ten overall. Then send in fresh critics. Three rounds at most | A round finds nothing serious |
| 8 | **`/add-project`** skill, tested on a made-up project you then remove | You | A new folder appears as a station without engine changes |
| 9 | **Morning report** | You | See the end of this file |

Prompt 7 (launch) is for him. Don't deploy.

## Working with many agents

- **Give each parallel builder its own copy of the code** (a git worktree), its own `npm install` and its own port from 3210 up. Two builds in one folder break each other.
- Builders stay inside their own folders and follow the station contract. They don't commit to `main`. You merge one station at a time, run the checks, and commit.
- `inbox/` isn't in git, so it's missing from those copies. Give agents its full path.
- Give every agent the whole brief: the spec sections it needs, the files it owns, what "done" means, and what to send back. Ask for screenshots and check results, not promises.
- Reviewers and critics start fresh and never review their own work.
- This laptop has 10 cores, so keep it to about 8 agents building or taking screenshots at the same time. **Measure frame rates only when nothing else is running**, or the numbers are wrong.

## What makes it good

- **Make the world a function of one number.** `progress`, 0 to 1, decides the marble, sky, shadows, grains and camera. Scrolling, "Let it run" and tests all just set `progress`. Expose `window.__world.seek(progress)` in development and with `?shoot`, so every screenshot is repeatable.
- **The look lives or dies on three things:** three clean tones per shape, one crisp shadow, and scale (tiny doors, huge walls). Get those right before adding anything.
- **The grains must feel like sand, not dots.** Vary size a little, stagger their arrival, let them stream along curves, let them settle.
- **The marble must feel heavy.** Fast at the bottom, slow at the top, a small dip where it lands.
- **Words are real HTML** over the scene, never painted into the 3D.
- **Sound:** make it gentle. When unsure, quieter and fewer. He judges it by ear tomorrow.
- Leave things out rather than letting them look cheap.

## Tested on this laptop on 22 December 2026

These versions install, type-check and build together in 8 seconds:
`next 16.5.3`, `react` and `react-dom 19.3.1`, `three 0.188.0`, `@types/three 0.188.0`, `@react-three/fiber 9.8.2`, `gsap 3.15.1`, `lenis 1.3.32`, `zod 4.6.7`, `typescript 7.1.2`, `playwright-core 1.66.1`. Node is 22.14.

- **Fonts:** `Anek_Latin` (with `axes: ["wdth"]`) and `STIX_Two_Text` work from `next/font/google`. Give each its own `const` line, or the build fails.
- **Port:** use **3200**. His Indence app uses 3000 and 8000. Always stop servers you start.
- **Screenshots and frame rates:** the app's browser pane may be hidden at night, so use `playwright-core` with the installed Edge. This uses the real graphics card even with the screen off:
  `chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] })`
- **Frame rate:** count `requestAnimationFrame` calls. This laptop is fast (RTX 3070 Ti, 165 Hz), so good numbers here prove little. Also slow the CPU 4x through CDP (`Emulation.setCPUThrottlingRate`) and stay under 150 draw calls and 300,000 triangles.
- **No WebGL:** test by making `HTMLCanvasElement.prototype.getContext` return `null` before the page loads. **React Three Fiber then crashes the whole page** unless you check for WebGL before mounting it and wrap it in an error boundary. Don't use software rendering flags: they crash the browser.
- **Audio** can be tested without speakers: an `AudioWorklet` runs fine in an `OfflineAudioContext`. Render to WAV and measure it with `earshot measure`.
- **earshot** works: `earshot make "a marimba note, warm" -o note.wav --pitch A4`.
- A missing favicon logs a 404, which counts as a browser error. Add an icon.
- `ffmpeg` is installed. Join screenshots into contact sheets to compare many states at a glance, and open single images at full size to judge detail.

## Checks to build in step 0

- `npm run check:claims`: words take numbers from `content/facts.json` through a component, such as `<Fact id="indence.tests" />`. The check fails on an unknown id, or on a digit typed straight into content (allow dates, version names and level numbers).
- `npm run check:site`: builds, starts on 3200, and fails on any browser error at 390, 768, 1440 and 2560 pixels wide, on an unreachable control when using only the keyboard, on a page that breaks with reduced motion or without WebGL, or on a frame rate under 30 with the slowed CPU.
- `npm run shoot`: screenshots at chosen `progress` values and sizes, joined into contact sheets in `docs/morning/`.
- Add `.claude/launch.json` (name `portfolio`, `npm run dev`, port 3200) so he can open the site with one click. List all commands in `CLAUDE.md`.

## What's missing, and what to do about it

| Missing | Do this |
|---|---|
| Resume without a phone number | Print `/read` to `public/resume.pdf` with Edge. No phone number anywhere |
| The contradiction paper | Describe the project from the spec. No results, no invented examples |
| Arteniq recording | Capture frames from the public site with Edge. Skip sections showing placeholder figures or sample testimonials. Claim no results. It stays on this computer until the launch checklist is done |
| His photo, a domain, analytics | Leave them out |

## The morning report

Rewrite `docs/MORNING.md` for someone who just woke up. Plain words, one screen, in this order:
1. What's there, and how to open it (`npm run dev`, then http://localhost:3200)
2. The contact sheet of the whole night
3. Three things to look at and three moments to listen to, because only he can judge them
4. What's weak or unfinished, honestly
5. Decisions you made for him
6. What you need from him
7. The status table

Keep pictures small (under 200 KB each) in `docs/morning/`. End your last message with the real output of `npm run build`, `npm run check:claims` and `npm run check:site`, and a clean `git status`.
