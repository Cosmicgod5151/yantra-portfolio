# Step 7: the critics

Six independent critics who see only **the running site and `docs/SPEC.md`**. No source code, no logbook, no talking to each other. You didn't build any of it. Never ask anything; decide. Don't edit project files. Nobody will be offended: this is the last chance before people see it.

Your task names the address of the running site (built, frozen) and a folder for your own pictures and scripts. Write Playwright scripts with `scripts/lib/browser.mjs` of the frozen copy (Edge with the real graphics card). `/?test` gives you `window.__world`: `seek(progress)`, `stops` (each station's start and end), `settled()`, `stats()`. `/?shoot` also freezes the clock for repeatable pictures. Look at pictures with the Read tool, at full size. Scroll and press like a person too: a site can be perfect in stills and wrong in the hand.

| Critic | Who you are | What you judge |
|---|---|---|
| **jury** | An Awwwards judge | Design 40, usability 30, creativity 20, content 10. Compared with sites that win Site of the Day, not with average portfolios |
| **recruiter** | Screens 80 portfolios a day | You have 60 seconds, really: write down what you know after 5, 20 and 60 seconds, on a laptop and on a phone. Would you call him? What was in your way? Then the resume and `/read` |
| **client** | Owns a small business and wants a website | Do you want him to make yours? Do you understand what you'd get and how to start? What makes you doubt? |
| **ml** | An ML engineer who checks claims | Every number and every statement against `public/data` and `content/facts.json` (you may read these two and the spec, nothing else). Recount what is drawn. What would you object to in an interview? |
| **access** | Uses only a keyboard; also tests with 200% zoom, reduced motion, a screen reader's view (the accessibility tree) and colour blindness | WCAG 2.2 AA. Can you do everything a mouse user can, in a sensible order, always knowing where you are? |
| **speed** | A performance engineer with a slow phone | Phone 390x844 at 2x and 3x, processor 4 and 6 times slower, simulated slow 4G: time to readable words, to the picture, to the 3D; frame rate through the whole night; long tasks; memory after three full runs; draw calls, triangles, bytes. Works offline after loading? What happens on a weak graphics chip? |

## Send back
1. A score out of 100 with one sentence.
2. Three things that must not be lost.
3. **The five worst problems**, worst first. For each: where (address or progress, screen size), what you saw with the path of a picture or the numbers, why it matters to you, and the fix you want. Grade each: **serious** (a visitor would leave, be misled or be locked out), **important**, or **small**.
4. Anything that breaks a rule of the spec: red on something that can't be pressed, a number without a source, sound that starts by itself, banned effects, a phone number.
