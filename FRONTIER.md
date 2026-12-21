# Keeping the benchmark on the frontier

The questions grade behaviour against "today's frontier", and the frontier moves every few
months. What is level 4 this quarter is level 3 next year. Two things keep the test honest:

1. **A frontier review every quarter.** It moves the numbers and answers to where the frontier is now.
2. **Calibration on real answers.** It replaces the hand-set percentile with the measured one.

The page warns visitors once an edition goes `BENCH.reviewEveryDays` (120) days without a review.

## Where the frontier lives

| What | File | Changes on review |
| --- | --- | --- |
| Edition and review date | `src/lib/bench.ts` → `BENCH` | every review |
| Numbers that date the questions | `src/lib/bench.ts` → `FRONTIER` | when the frontier moved |
| Wording of questions and answers | `src/lib/questions.ts` | when a behaviour changed kind, not just size |
| Knowledge check and its answer key | `src/lib/questions.ts` → `KNOWLEDGE` | when a question became common knowledge or its answer stopped being true |
| Percentile anchors | `src/lib/calibration.json` | written by `npm run calibrate` |
| Top-1% gate (the three behaviours it requires) | `src/lib/scoring.ts` → `meetsOnePct` | when those behaviours became ordinary |
| Time-displacement anchors | `src/lib/scoring.ts` → `MONTH_ANCHORS` | when "the mainstream" moved |

`FRONTIER` today (2026.12.2):

| Key | Value | Question | What it stands for |
| --- | --- | --- | --- |
| `retestMonths` | 3 | retest | How old a failure must be to be worth re-testing |
| `longTaskMinutes` | 20 | waiting | A hand-off long enough that watching it is wasted time |
| `driftMinutes` | 40 | giveup | A run long enough that killing it should feel costly |
| `fleet` | 3 | parallel | Where running a fleet of agents starts (level 3); also the top-1% gate |
| `swarm` | 10 | parallel | A swarm (level 4) |
| `spend` | $60 / $150 / $1,500 | spend | Casual use / the start of serious use / heavy spend; set between the common plan prices ($20, $100, $200), never on them |
| `lookbackMonths` | 18 | multiple | How far back the output comparison reaches |

## The quarterly review

1. **Collect signals since the last review.** Read release notes from the major model labs and
   agent products; check public task-horizon evals (how long a task an agent completes on its
   own); check consumer and team plan prices and what a heavy user spends; note any agent
   security incident that changed common practice.
2. **Read the latest calibration report** (`npm run calibrate -- --dry-run`). Its warnings name the
   questions that have stopped separating people:
   - one answer picked by over 70%: the levels are out of date;
   - levels 0–1 almost never picked: last year's frontier is this year's floor;
   - item-rest correlation under 0.2, or a dimension's α under 0.5: the question measures
     something else;
   - a knowledge question over 90% get right (too easy), or fewer get right than a blind guess
     (check the wording and the key).
3. **Move the numbers first.** If agents now run twice as long unattended, double
   `longTaskMinutes` and `driftMinutes`; if a basic plan now costs more, move `spend.basic`.
   Questions read these values, so the wording follows.
4. **Rewrite answers only when the behaviour changed kind.** Example: if orchestrated swarms are
   ordinary, level 4 of `parallel` becomes something new and today's level 4 drops to level 3.
   Keep each question's five levels in the same order of maturity and keep `order` shuffled.
5. **Review the knowledge check.** Each of the 5 questions must still have exactly one right
   answer: re-read every key and explanation against how models and agents work today (billing,
   context handling and attack names all change). Replace a question that over 90% get right
   with a harder one from the same area, and keep the right answer in a different slot from
   question to question. Changing a question or its key needs a new edition.
6. **Bump the edition.** Set `BENCH.version` to the new `YYYY.MM` (a second edition in the same month adds `.2`, `.3`, …) and `BENCH.reviewedAt` to today.
   Answers collected under the old edition are not mixed into the new calibration; the new
   edition starts on the hand-set model (or the old anchors, copied by hand, if little moved)
   until it has enough answers.
7. **Check and ship.** `npm test && npm run build`, then deploy. Old share links still open:
   they carry `v=` and show a note that they are rescored on the new edition.

Adding or removing a question changes the answer code (one character per question, 22 today).
Do that only together with a migration that widens `answers` in `supabase/migrations`, and add
the old order of question ids to `EARLIER` in `src/lib/scoring.ts` so old links still open.

## Calibration

1. Create a Supabase project and run `supabase/migrations/0001_responses.sql`. The browser can
   only insert; nothing it sends identifies a person.
2. Copy `.env.example` to `.env` and fill in the four values. `VITE_` values reach the browser;
   the service-role key must never get a `VITE_` prefix.
3. Rebuild and deploy. The page now tells visitors what is sent and lets them opt out.
4. Run the script whenever you like. Until an edition has `MIN_SAMPLE` (1,000) answers it only
   records the count, and the page keeps the default model and says how many answers are in.
   The page also refuses anchors below that count, so a hand-edited file cannot switch it early.
   Once calibrated, above the last score that `MIN_TAIL` (30) respondents reach, the curve
   continues in the shape of the model, scaled to meet the last measured point
   (`src/lib/anchors.ts`). Both thresholds live in `src/lib/bench.ts`.

   ```bash
   npm run calibrate -- --sample-share 0.15
   ```

   `--sample-share` is the share of knowledge workers the respondents stand for. People who take
   an AI test use AI more than most, so the raw sample would rank everyone too low. The default
   is `DEFAULT_SAMPLE_SHARE` (0.15) in `src/lib/bench.ts`, from Gallup's 15% of US employees
   using AI daily (May 2026) and Microsoft's 16% "Frontier Professionals" (2026 Work Trend
   Index). Update it at each review from the newest such survey and note the source.
5. Review the printed report, commit `src/lib/calibration.json`, rebuild and deploy. The result
   page then says the percentile is calibrated on N answers.

The insert endpoint is open to anyone, so junk rows are possible. The report lists the three
most repeated answer sets and, once there are 30 answers, warns about any that makes up over 2%
of the sample (3 rows or more); delete those rows
before writing anchors.

Only a sheet started blank on the current edition is sent. A half-finished sheet from an older
edition is discarded when the page loads; a finished one is shown as that edition's report and
never resubmitted; answers carried over from an earlier question set can be finished and scored
but are not sent.

## Automating the signal-gathering

A monthly scheduled agent can do step 1 and draft steps 3–5 as a pull request for a person to
review. It must never merge or deploy on its own. Prompt to schedule once the repo has a remote:

> Read FRONTIER.md and src/lib/bench.ts in this repo. Research what changed at the AI frontier
> since BENCH.reviewedAt: model and agent releases, public task-horizon evals, plan prices and
> typical heavy-user spend, and agent security practice. For each FRONTIER value and each
> question in src/lib/questions.ts, say whether it still matches the frontier, with sources.
> For each KNOWLEDGE question, say whether its answer key and explanation are still true.
> If something moved, open a pull request that changes FRONTIER (and answer wording only where
> the behaviour changed kind), bumps BENCH, and runs npm test. List every source in the PR body.
> Do not merge.
