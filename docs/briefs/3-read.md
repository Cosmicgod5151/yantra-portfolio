# Step 3: the Read page and the resume

`/read` is for the recruiter with 60 seconds, for screen readers and for old computers. Every fact on the site, as one fast, plain, beautiful page. No 3D, almost no JavaScript.

## The page
1. **First screen:** name, what he does in one line, open to roles and website projects, where he is, and the links: email, GitHub, LinkedIn, resume (PDF), "See it as a night" (the 3D site). Then the three strongest things he has done, one line each with one number each.
2. **Projects,** Indence first and longest. For each: one line, how and why in two or three sentences, the numbers with sources, tools used, links. The four smaller ones in the order of the spec. Tell the drowsiness story straight: it is one of the best things on the page. Describe the contradiction research without results. For Arteniq claim no results.
3. **Skills** grouped as in `content/profile.json`, no percentage bars.
4. **Certificates:** all 13 with date, issuer and verify link, the 7 featured first.
5. **Education, contact.** Never a phone number.

All words that already exist in `content/stations` should come from there, so nothing is written twice and nothing can disagree. Where a station isn't built yet, write its short text in `content/stations/<slug>/read.mdx`; the station's builder will keep it up to date.

## Look
Bone ground, night ink text, one narrow measure (under 70 characters), Anek Latin set with care: the headline sizes do the work, no boxes, no cards. One band of the five dusk colours at the very top is allowed, flat. Links cobalt, small red text deep vermilion. It should look like the printed programme of the same show. Use the `frontend-design:frontend-design` skill; where it and the spec disagree, the spec wins.

## The resume
There is no `inbox/resume-web.pdf`. Make a print style for `/read` (or a small `/read/resume` route that isn't linked in the menu) that prints as a clean resume of one page, two at most, and a script `scripts/resume.mjs` that prints it to `public/resume.pdf` with the installed Edge (`page.pdf()` through `scripts/lib/browser.mjs`). Real text, not a picture; sensible file size; the document title is "Ashirwad Pratap Singh, resume". No phone number anywhere. Read `inbox/BEFORE-LAUNCH.md` in the main folder for what the resume must not claim: honest aircraft numbers, 17,530 papers and not 19,000+, no "4.2x" and no "158,000+".

## Done means
- A stranger can say what he does and what Indence is after 60 seconds.
- Lighthouse on `/read`: 95 or more in every category. Use `npx lighthouse` against the built site with `CHROME_PATH` set to the installed Edge. Report the four numbers.
- Works without JavaScript, at 390 to 2560 px, by keyboard, and at 200% zoom.
- Send back pictures at 390, 1440 and the PDF pages turned into pictures.
