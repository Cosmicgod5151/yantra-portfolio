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

The website isn't created yet. Prompt 1 sets it up. When it exists, list its commands here: develop, build, test, `check:claims`, screenshots.
