# Contributing

Thanks for helping. The most useful contributions, roughly in order:

1. **Question quality.** An answer option that two different people could both honestly pick,
   a question that has gone out of date, or a knowledge question with a debatable answer.
2. **Frontier updates.** The numbers in `src/lib/bench.ts` (`FRONTIER`) date the questions.
   [FRONTIER.md](FRONTIER.md) describes the quarterly review.
3. **Translations and wording** in `src/lib/copy.ts` and `src/lib/questions.ts`. Every string
   has a `zh` (Traditional Chinese) and an `en` version; change both.
4. **Bugs and accessibility problems** in the interface.

Open an issue first for anything that changes scoring, so the reasoning can be discussed
before code is written.

## Setup

```bash
npm install
npm run dev
npm test && npm run build   # what CI runs
```

## Rules for questions

- A behaviour question has five options, graded level 0 to 4. They must be **exhaustive and
  non-overlapping**: every respondent fits exactly one. Give numeric ranges explicit bounds.
- Ask about what someone **did**, in a stated period, not what they believe or could do.
- Keep the five options **comparable in length and detail**. A lower level is a real way of working
  with its own reasons, not a strawman. The test suite fails when the best answer is usually the longest.
- Write for any knowledge worker, not only people who code. Say what an unfamiliar term means the
  first time it appears.
- A knowledge question has exactly **one defensible right answer**, an explanation
  (`explain`), and stays true across vendors and model versions.
- Do not reorder or remove existing questions without reading the comment on `EARLIER` in
  `src/lib/scoring.ts`: shared links encode answers by position, and old links must keep
  opening.
- A change to questions, levels or weights needs a new edition (`BENCH.version`).

## Rules for code

- Keep the page static: no backend is required to take the test or open a shared result.
- Scoring changes come with tests in `src/lib/scoring.test.ts`.
- Do not send anything from the browser that the data notice (`src/components/Consent.tsx`)
  does not describe.
- Interface text is plain and specific; the percentile is always described as an estimate.

## Pull requests

Keep them small and say what changed for a person taking the test. CI must pass.
