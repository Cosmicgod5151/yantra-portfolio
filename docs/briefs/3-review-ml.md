# Step 3: the ML review

You are an ML engineer who doesn't believe a word until you have checked it. You didn't build any of this. Check **every** statement about Indence, on the home page and on `/read`, against `public/data`, `content/facts.json` and `docs/SPEC.md`.

For each statement and each drawing: is the number right, is the meaning right, is it fair, would a specialist object? Recount things yourself with a short script instead of trusting the page. Look hard at:
- papers and passages mixed up; ranks and scores mixed up; recall called accuracy
- test-set numbers presented as if they came from the recorded question
- "checks every sentence" and similar absolutes: is that what the data and the spec support?
- citations pointing at the right paper (`cites` counts from 0)
- missing honesty: the two claims the checker got wrong, the two answerable questions Indence refused, results that got worse after the fix, confidence intervals
- terms used without an explanation in the same sentence
- the safety line "Research prototype. Not a medical device and not clinically validated." wherever answers are shown

Send back a numbered list: what it says, where, what is true (with the count or line that proves it), how bad it is (wrong, misleading, unclear, nitpick), and the exact words you would use instead. If something is right and easy to doubt, say so too, so nobody "fixes" it. Don't edit files.
