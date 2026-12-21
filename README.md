# The AI 1% Test

**Take it: https://kh95314.github.io/ai-one-percent/** (繁體中文 by default, English one click away)

A 22-question self-assessment that estimates where you stand in the AI era: the 99% whose
output still grows linearly, the 1% whose output compounds, or the 0.0001% at the frontier.
17 questions ask what you actually did last week; 5 knowledge questions with one right
answer check the claims. It takes about six minutes, needs no account, and runs entirely in
the browser.

![The result page: a percentile, a tier and five dimension scores](docs/result.png)

## What to know before you trust the number

- **The percentile is a model estimate, not survey data.** The curve that turns a score into
  "top X%" is hand-set until enough real answers are collected to calibrate it. The page says
  so wherever the number appears.
- **Answers are self-reported.** The knowledge check and the contradiction checks catch some
  overclaiming, not all of it.
- **The frontier moves.** Questions are written against a dated edition (`2026.12` today) and
  the page warns when an edition is overdue for review. See [FRONTIER.md](FRONTIER.md).
- **Your answers stay in your browser** in this deployment. Anonymous answer collection for
  calibration exists in the code, is off unless a Supabase project is configured, and has an
  opt-out shown before anything is sent.
- The framing (99% / 1% / 0.0001%) draws on Elad Gil's essay "AI 10X acceleration in 2027".
  This project is independent and not affiliated with him.

## Run it locally

Needs Node 22 or later.

```bash
npm install
npm run dev      # local dev server
npm test         # scoring model and question bank tests
npm run build    # type-check and production build
npm run calibrate -- --dry-run --file answers.json   # report on real answers (see FRONTIER.md)
```

Pushing to `main` runs the tests and publishes the site to GitHub Pages
(`.github/workflows/pages.yml`). To host your own copy, fork the repository and set
**Settings → Pages → Source** to **GitHub Actions**.

## Contributing

Better questions, sharper answer options, translations and frontier updates are all welcome.
[CONTRIBUTING.md](CONTRIBUTING.md) explains how a question is graded and what a change needs
to pass review.

## How it is put together

| Path | What it holds |
| --- | --- |
| `src/lib/bench.ts` | Edition, review date and the frontier numbers the questions are written against |
| `src/lib/questions.ts` | 17 behaviour questions (3 or 4 per dimension, 5 answers graded level 0 to 4) and the 5-question knowledge check (`KNOWLEDGE`: answer key and explanations) |
| `src/lib/scoring.ts` | Dimension scores, composite, percentile and time-displacement mapping, contradiction checks, URL encoding |
| `src/lib/copy.ts` | All bilingual text: interface, tier diagnoses, 30-day plans |
| `src/lib/card.ts` | The 1200 x 630 PNG score card, drawn on a canvas |
| `src/components/` | Intro, quiz, result, log-scale chart, radar chart |
| `src/lib/anchors.ts` | Builds percentile anchors from real composites (used by the calibration script) |
| `src/lib/storage.ts` | localStorage that never throws |
| `src/components/Consent.tsx` | The data notice and opt-out switch, shown before anything is sent |
| `src/lib/calibration.json` | Percentile anchors measured on real answers, written by `scripts/calibrate.ts` (empty until calibrated) |
| `src/lib/telemetry.ts` | Anonymous answer submission for calibration; off unless configured, with opt-out |
| `scripts/calibrate.ts` | Calibration and item-quality report |
| `scripts/share-pages.ts` | Writes one small page per tier and language into the build, so a shared link previews with that tier's image (`public/s/`), plus the English entry page `/en/` |
| `supabase/migrations/` | The insert-only `responses` table |
| `src/components/ui.tsx` | Design-system primitives: Card, Pill, Bar |
| `src/index.css` | Design tokens (color, type) and the panel, button, option and motion styles |

Open `/?ds=1`, or use the footer link, for the living design-system reference.

## Scoring model

- Answer levels 0 to 4 are worth 0, 20, 45, 75, 100 points; a dimension is the mean of its questions.
- Behaviour score = 75% weighted mean (workflow 25%, evals 25%, output 20%, frontier 15%, leverage 15%) + 25% weakest dimension.
- Knowledge score: right 100, wrong 0, "I'm not sure" 25 (what a blind guess among four earns on average), averaged over the 5 questions.
- Top-1% gate: a result enters the top 1% only with whole work handed to agents (3 or more in parallel, or the main recurring work delivered end to end) acceptance criteria written before work starts, and at least double the output shipped before; otherwise it stops at the top 1.1%. Sources are in the comment on `ONE_PCT_GATE_PCT` in `src/lib/scoring.ts`.
- Composite = 85% behaviour + 15% knowledge.
- A claim that another answer contradicts (many agents on $0 of spend, many agents with permissions wide open, five times the output with nothing to check it against) is not credited above level 2. Nothing is subtracted, so improving any answer can never lower the score; a test checks this on random answer sheets.
- Up to 5 points come off when reported practice runs far ahead of the knowledge check (fewer than half right). The deduction grows gradually with the reported practice.
- Answer options are kept comparable in length, so the wording does not give the grading away. A test fails if always picking the longest (or shortest) option lands inside the top 5%.
- The composite is converted to "top X%" on a log scale. Until `calibration.json` holds anchors for the current edition, the hand-set anchors in `scoring.ts` are used; they are a model, not survey data.
- A result cannot go below the top 0.002% without the early-access answer.
- A result is shared as `?r=` followed by 22 characters, one per question (15- and 20-digit links from earlier question sets still open; questions they lack are not scored) plus `v=` with the edition, so a link reproduces the full report with no backend and says when it was answered on an older edition.

## Staying current

The frontier moves, so the test has editions. `FRONTIER.md` has the quarterly review, the calibration steps and a prompt for a scheduled agent that drafts each review as a pull request.

## License

[MIT](LICENSE)
