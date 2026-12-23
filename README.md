# Yantra

The portfolio of [Ashirwad Pratap Singh](https://www.linkedin.com/in/ashirwadpratap): one night at an observatory that is also a marble machine.

**See it: [ashirwadpratap.vercel.app](https://ashirwadpratap.vercel.app)**

![The name ASHIRWAD as eight buildings at dusk](public/og.jpg)

A star falls, becomes a marble, and rolls from dusk to sunrise. Every station is a project, and every instrument shows something true about it: a well whose gate stops questions with patient details, an arc the marble can only climb as far as the model really scored, a dial that always says "drowsy" because the network did.

- **The night:** [the start](https://ashirwadpratap.vercel.app/)
- **The plain page**, for people in a hurry: [/read](https://ashirwadpratap.vercel.app/read)
- **How it was made**, with Claude Code: [/making-of](https://ashirwadpratap.vercel.app/making-of)

## What is worth a look in the code

- **One number moves everything.** `src/engine/world.ts` holds how far the night has come. Scrolling, "Let it run" and the tests all set it; sky, light, camera, grains and marble only read it. So it runs backwards too.
- **No source, no number.** Every number on the site is in `content/facts.json` with the place it came from. `npm run check:claims` reads the finished pages and fails on any number without one.
- **A project is a folder.** Add one in `src/stations` and `content/stations`, and the track, the menu, the skills and the plain page find it by themselves. `npm run add-project` starts one from a ready-made instrument.
- **It is checked like a visitor would use it.** `npm run check:site` opens the site at several sizes, by keyboard only, with reduced motion, without WebGL and on a slowed processor, and measures the contrast of the words against what is really behind them.

Built with Next.js, React, three.js with React Three Fiber, and Web Audio. The rules it was built by are in `docs/SPEC.md`, the prompts in `docs/PROMPTS.md`.

## Run it

```bash
npm install
npm run dev     # http://localhost:3200
```

The checks use an installed Microsoft Edge.

## Credits

Paper titles come from PubMed Central. The aircraft model was trained on [Innovation Hangar v2](https://universe.roboflow.com/innovation-hangar/innovation-hangar-v2) from Roboflow Universe, CC BY 4.0. Set in Anek Latin by Ek Type. The pictures of the Arteniq website belong to the studio and are shown with its permission. Sounds were made with earshot.

Indence is a research prototype. It is not a medical device and not clinically validated.

You are welcome to read and learn from the code. The design, the words and the name are mine; please don't publish a copy of the site as your own.
