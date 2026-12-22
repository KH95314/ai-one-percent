# The AI 1% Test · AI 前 1% 測驗

**Where do you stand in the AI era?** Answer 22 questions about how you actually work with AI
and get an estimate of your percentile, your tier, and a 30-day plan for your weakest area.

**[Take the test →](https://kh95314.github.io/ai-one-percent/)** · about 6 minutes · no account ·
繁體中文 by default, [English](https://kh95314.github.io/ai-one-percent/en/) one click away

[中文說明](#中文說明) · [How it works](#how-it-works) · [Privacy](#privacy) ·
[Limits](#before-you-trust-the-number) · [For developers](#for-developers)

![The share card: Top 0.67%, Exponential operator, marked in pink in a pyramid of people with seven tiers and one gold figure at the top](docs/result.png)

## What you get

- **A percentile estimate.** "Top X%", placed on a scale from the 99% whose output still grows
  linearly, through the 1% whose output compounds, to the 0.0001% at the frontier.
- **A tier**, from Spectator to Frontier (table below).
- **Five dimension scores**, with your weakest one marked.
- **A 30-day plan** for that weakest dimension, pitched at your current level.
- **A shareable link and image card.** The page behind a shared link shows your score, tier and
  dimensions. The link's address holds your answers, one digit per question, so anyone who has
  the link can read them. The image card shows your estimated percentile and marks your place in
  a seven-tier crowd pyramid (crowd sizes are illustrative), and carries no answers.

## How it works

1. **17 behaviour questions** ask what you actually did in the past 30 days, not what you would
   do. Each has five answers graded from 0 to 4.
2. **5 knowledge questions** with one right answer check whether the reported practice holds up.
3. **Your score** combines the two and is placed on a log scale to estimate your percentile.

The questions are written so a non-programmer can answer them, and the answer options are kept
similar in length so the wording does not give the grading away.

### The five dimensions

| Dimension | What it asks |
| --- | --- |
| Frontier awareness | How current your picture of AI is, and how often you re-test it |
| Workflow and parallelism | One chat window, or several agents working for you at once |
| Leverage and capital | Whether tokens are a cost you trim or capital you allocate |
| Checks and taste | Whether you can define "good" and have it checked repeatedly |
| Compounding output and security | What you really ship, how fast you abandon, how tightly you hold permissions |

### The tiers

| Tier | Rank | Top |
| --- | --- | --- |
| Frontier | SSS | ≤ 0.0005% |
| Swarm architect | SS | ≤ 0.05% |
| Exponential operator | S | ≤ 1% |
| Workflow rebuilder | A | ≤ 5% |
| Power user, still linear | B | ≤ 20% |
| Chat-window user | C | ≤ 50% |
| Spectator | D | > 50% |

Reaching the top 1% takes more than high answers: whole tasks handed to agents, acceptance
criteria written before the work starts, and at least double the output shipped before.

## Before you trust the number

- **The percentile is a model estimate, not survey data.** The curve that turns a score into
  "top X%" is set by hand until enough real answers are collected to calibrate it. The page says
  so wherever the number appears.
- **Answers are self-reported.** The knowledge check and the consistency checks catch some
  overclaiming, not all of it.
- **The frontier moves.** Questions belong to a dated edition (`2026.12.2` today) and are reviewed
  every quarter. The page warns when an edition is overdue. See [FRONTIER.md](FRONTIER.md).

## Privacy

- Everything runs in your browser. Your answers are saved only in your browser's local storage.
- A shared link carries your answers in the address (`?r=…`), so anyone with the link can see
  your result. Share it only where you are comfortable with that.
- The code contains an optional, anonymous answer collection for calibrating the percentile. It
  is **off** on the public site, and when switched on it shows a notice and an opt-out before
  anything is sent.

## Credit

The 99% / 1% / 0.0001% framing draws on Elad Gil's essay "AI 10X acceleration in 2027". This
project is independent and not affiliated with him.

---

## 中文說明

**你在 AI 時代是前百分之幾？** 回答 22 題關於你實際怎麼用 AI 的問題，得到你的百分位估計、
等級，以及針對最弱一項的 30 天計畫。

**[開始測驗](https://kh95314.github.io/ai-one-percent/)**：約 6 分鐘，不用註冊，全部在瀏覽器裡完成。

- **怎麼算**：17 題問你過去 30 天實際做過什麼，5 題知識題檢查說法是否站得住。兩者合併後，
  換算成「前 X%」。
- **五個面向**：認知前沿度、工作流與並行度、槓桿與資源觀、驗證與品味、複利產出與資安。
- **七個等級**：場外旁觀者（D）、聊天視窗使用者（C）、線性的進階使用者（B）、工作流重構者（A）、
  指數操作者（S，前 1%）、群集架構師（SS）、前沿（SSS）。
- **請記得這是估計**：百分位曲線目前是人工設定的模型，不是調查數據；答案是自我回報。
- **隱私**：答案只存在你的瀏覽器。分享連結的網址裡帶有你的答案，拿到連結的人就看得到結果。
  公開網站沒有收集任何資料。
- 99% / 1% / 0.0001% 的說法參考 Elad Gil 的文章〈AI 10X acceleration in 2027〉，本專案與他無關。

---

## For developers

### Run it locally

Needs Node 22 or later.

```bash
npm install
npm run dev      # local dev server
npm test         # scoring, questions, telemetry and pyramid layout
npm run build    # type-check, production build and per-tier share pages
npm run calibrate -- --dry-run --file answers.json   # report on real answers (see FRONTIER.md)
```

To regenerate the link previews (14 per tier and language in `public/s/`, plus `public/og.png` and
`public/og-en.png` for the home pages), run
`node --import tsx scripts/share-pages.ts --images` with Chrome installed and Google Fonts accessible.
The generator waits for the web fonts and stops before replacing any images if loading fails. Set `CHROME_BIN`
if Chrome is outside the default macOS location or unavailable as `google-chrome` on PATH.
Each 1200 × 630 preview highlights a tier and shows its range. Exact estimates appear
only on personal cards and reports.

Pushing to `main` runs the tests and publishes the site to GitHub Pages
(`.github/workflows/pages.yml`). To host your own copy, fork the repository and set
**Settings → Pages → Source** to **GitHub Actions**.

### Contributing

Better questions, sharper answer options, translations and frontier updates are all welcome.
[CONTRIBUTING.md](CONTRIBUTING.md) explains how a question is graded and what a change needs to
pass review. To suggest a question without writing code, open an issue with the
**Question or answer problem** template.

### Scoring model

- Answer levels 0 to 4 are worth 0, 20, 45, 75, 100 points; a dimension is the mean of its questions.
- Behaviour score = 75% weighted mean (workflow 25%, evals 25%, output 20%, frontier 15%, leverage 15%) + 25% weakest dimension.
- Knowledge score: right 100, wrong 0, "I'm not sure" 25 (what a blind guess among four earns on average), averaged over the 5 questions.
- Composite = 85% behaviour + 15% knowledge.
- Top-1% gate: a result enters the top 1% only with whole work handed to agents (3 or more in parallel, or the main recurring work delivered end to end), acceptance criteria written before work starts, and at least double the output shipped before; otherwise it stops at the top 1.1%. Sources are in the comment on `ONE_PCT_GATE_PCT` in `src/lib/scoring.ts`.
- A claim that another answer contradicts (many agents on $0 of spend, many agents with permissions wide open, five times the output with nothing to check it against) is not credited above level 2. Nothing is subtracted, so improving any answer can never lower the score; a test checks this on random answer sheets.
- Up to 5 points come off when reported practice runs far ahead of the knowledge check (fewer than half right, with each "I'm not sure" counted as a quarter of a right answer, so admitting it never costs more than guessing). The deduction grows gradually with the reported practice.
- A test fails if always picking the longest (or shortest) option lands inside the top 5%, or if the right knowledge answer is the shortest or longest of its four.
- Spend brackets ($60 / $150 / $1,500 a month) sit between the common plan prices, so a few dollars either side of a plan never changes the answer.
- The composite is converted to "top X%" on a log scale. Until `calibration.json` holds anchors for the current edition, the hand-set anchors in `scoring.ts` are used.
- A result cannot go below the top 0.002% without the early-access answer. The illustrative time line never runs ahead of a gate: a gated result is placed in time as the score that sits at the gate.
- A result is shared as `?r=` followed by 22 characters, one per question (15- and 20-digit links from earlier question sets still open; questions they lack are not scored) plus `v=` with the edition, so a link reproduces the report with no backend and says when it was answered on an older edition. Editions are `YYYY.MM`, with `.2`, `.3`… for a second edition in the same month.

### Project layout

| Path | What it holds |
| --- | --- |
| `src/lib/bench.ts` | Edition, review date and the frontier numbers the questions are written against |
| `src/lib/questions.ts` | 17 behaviour questions (3 or 4 per dimension, 5 answers graded level 0 to 4) and the 5-question knowledge check (`KNOWLEDGE`: answer key and explanations) |
| `src/lib/scoring.ts` | Dimension scores, composite, percentile and time-displacement mapping, contradiction checks, URL encoding |
| `src/lib/copy.ts` | All bilingual text: interface, tier diagnoses, 30-day plans |
| `src/lib/card.ts` | Personal 1200 × 630 score cards at 2× and tier previews at 1× |
| `src/lib/pyramid.ts` | Deterministic crowd layout and canvas painter shared by cards, previews and reports |
| `src/components/Pyramid.tsx` | Responsive report pyramid, accessible description and motion preferences |
| `src/lib/share.ts` | Share links and share text |
| `src/components/` | Intro, quiz, result, log-scale chart, radar chart, design-system primitives |
| `src/components/Consent.tsx` | The data notice and opt-out switch, shown before anything is sent |
| `src/lib/storage.ts` | localStorage that never throws |
| `src/lib/telemetry.ts` | Anonymous answer submission for calibration; off unless configured, with opt-out |
| `src/lib/anchors.ts` | Builds percentile anchors from real composites (used by the calibration script) |
| `src/lib/calibration.json` | Percentile anchors measured on real answers, written by `scripts/calibrate.ts` (empty until calibrated) |
| `scripts/calibrate.ts` | Calibration and item-quality report |
| `scripts/share-image.html` | Headless Chrome template for the tier images |
| `scripts/share-pages.ts` | Generates preview PNGs with `--images`. Writes one small page per tier and language into the build, so a shared link previews with that tier's image (`public/s/`), plus the English entry page `/en/` |
| `supabase/migrations/` | The insert-only `responses` table |
| `src/index.css` | Design tokens (color, type) and the panel, button, option and motion styles |

Open `/?ds=1`, or use the footer link, for the living design-system reference.

### Staying current

The test has editions. [FRONTIER.md](FRONTIER.md) has the quarterly review, the calibration
steps and a prompt for a scheduled agent that drafts each review as a pull request.

## License

[MIT](LICENSE)
