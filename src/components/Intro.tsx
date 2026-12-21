import { BENCH, REPO_URL } from '../lib/bench'
import { DIM_DESC, DIM_NAME, TIER, UI, fill, timeLine } from '../lib/copy'
import { Consent } from './Consent'
import { DIMS, type Lang } from '../lib/questions'
import { RANK, TIER_LADDER, computeResult, decodeAnswers, displacedQuarter, formatPct } from '../lib/scoring'
import { LogChart } from './LogChart'
import { Radar } from './Radar'
import { Bar, Card, Pill } from './ui'

/** A real report computed from a fixed set of answers, so the page shows the product itself. */
const SAMPLE = computeResult(decodeAnswers('2333323312233214312001')!)

function SampleReport({ lang }: { lang: Lang }) {
  const tier = TIER[SAMPLE.tier]
  return (
    <Card className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <span className="label">{UI.sample[lang]}</span>
        <Pill>
          {UI.rank[lang]} {RANK[SAMPLE.tier]}
        </Pill>
      </div>
      <p className="mt-6 flex items-baseline gap-3 leading-none font-medium">
        <span className="text-xl">{UI.top[lang]}</span>
        <span className="h2">{formatPct(SAMPLE.topPct)}%</span>
      </p>
      <p className="mt-3 text-2xl font-medium">{tier.name[lang]}</p>
      <p className="text-soft mt-1.5 max-sm:hidden">{timeLine(lang, SAMPLE.months, displacedQuarter(SAMPLE.months))}</p>
      <ul className="border-line mt-6 space-y-3.5 border-t pt-6 max-sm:hidden">
        {DIMS.map((d) => (
          <li key={d} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[11rem_1fr_2rem]">
            <span>{DIM_NAME[d][lang]}</span>
            <span className="figure sm:order-3 sm:text-right">{Math.round(SAMPLE.dims[d])}</span>
            <span className="col-span-2 sm:col-span-1">
              <Bar value={SAMPLE.dims[d]} accent={d === SAMPLE.weakest} />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** One small diagram per dimension, drawn in the same ink as the charts. */
const DIAGRAM: Record<(typeof DIMS)[number], React.ReactNode> = {
  // Stacked S-curves: each new model starts a new curve.
  frontier: (
    <>
      <path d="M12 100C52 100 52 72 92 72" />
      <path d="M72 80C112 80 112 46 152 46" />
      <path d="M132 54C164 54 164 18 190 18" />
    </>
  ),
  // One line of work fanning out into parallel lanes.
  workflow: (
    <>
      {[24, 48, 72, 96].map((y) => (
        <path key={y} d={`M24 60C60 60 50 ${y} 86 ${y}H176`} />
      ))}
      <circle cx="24" cy="60" r="5" fill="currentColor" stroke="none" />
    </>
  ),
  // Spend turning into output: each bar taller than the last.
  leverage: (
    <>
      {[14, 24, 38, 60, 92].map((h, i) => (
        <rect key={h} x={22 + i * 34} y={106 - h} width="20" height={h} rx="3" fill="currentColor" stroke="none" opacity={0.35 + i * 0.16} />
      ))}
    </>
  ),
  // A checklist: criteria written down, each one checked.
  evals: (
    <>
      {[22, 48, 74, 100].map((y, i) => (
        <g key={y}>
          <rect x="20" y={y - 9} width="18" height="18" rx="4" />
          {i < 3 && <path d={`M24.5 ${y}l3.5 3.5 6-7`} />}
          <path d={`M52 ${y}H${[170, 140, 156, 120][i]}`} opacity={i < 3 ? 1 : 0.4} />
        </g>
      ))}
    </>
  ),
  // Shipped work compounding step by step.
  output: <path d="M12 104H52V82H92V58H132V32H190" />,
}

interface Props {
  lang: Lang
  hasProgress: boolean
  /** A finished sheet is saved: the button opens the report instead of the quiz. */
  hasResult: boolean
  onStart: () => void
  onDesignSystem: () => void
}

export function Intro({ lang, hasProgress, hasResult, onStart, onDesignSystem }: Props) {
  const start = hasResult ? UI.viewResult[lang] : hasProgress ? UI.resume[lang] : UI.start[lang]
  return (
    <>
      <main>
        <section className="screen">
          <div className="wrap grid items-start gap-x-6 gap-y-10 lg:grid-cols-12">
            <div data-enter className="hero-text lg:col-span-6">
              <h1 className="display text-[2.25rem] whitespace-pre-line sm:text-[3.5rem] lg:text-[2.75rem] xl:text-[3.75rem]">{UI.headline[lang]}</h1>
              <p className="text-soft mt-6 max-w-[33em] text-lg leading-[1.7]">{UI.lede[lang]}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button type="button" onClick={onStart} className="btn btn-primary btn-lg max-sm:w-full">
                  {start}
                </button>
                <span className="text-muted">{UI.startMeta[lang]}</span>
              </div>
            </div>
            <div data-enter data-visual className="lg:col-span-5 lg:col-start-8">
              <SampleReport lang={lang} />
            </div>
          </div>
        </section>

        <section className="screen">
          <div className="wrap">
            <h2 className="h2">
              {UI.curveHead[lang]} <span className="text-muted">{UI.curveSub[lang]}</span>
            </h2>
            <Card className="mt-10 p-5 sm:p-8">
              <LogChart lang={lang} height={window.innerWidth >= 1024 ? 440 : 340} />
            </Card>
          </div>
        </section>

        <section className="screen">
          <div className="wrap">
            <h2 className="h2">{UI.ladderTitle[lang]}</h2>
            <div className="mt-10 grid items-center gap-x-6 gap-y-10 lg:grid-cols-12">
              <ol className="border-line border-t lg:col-span-6">
                {TIER_LADDER.map(({ tier, within }) => (
                  <li key={tier} className="border-line flex items-center justify-between gap-4 border-b py-3.5">
                    <span className="text-lg font-medium">
                      {TIER[tier].name[lang]}
                      <span className="text-muted ml-3 font-mono text-[0.8125rem] font-normal">{RANK[tier]}</span>
                    </span>
                    <span className="figure">{within === 100 ? '> 50%' : `≤ ${formatPct(within)}%`}</span>
                  </li>
                ))}
              </ol>
              <Card className="p-6 sm:p-8 lg:col-span-5 lg:col-start-8">
                <Radar lang={lang} dims={SAMPLE.dims} weakest={SAMPLE.weakest} />
              </Card>
            </div>
          </div>
        </section>

        <section className="screen">
          <div className="wrap">
            <h2 className="h2">{UI.measures[lang]}</h2>
            <ul className="mt-10 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
              {DIMS.map((d) => (
                <li key={d}>
                  <Card className="flex h-full gap-x-4 p-4 max-sm:items-center sm:flex-col">
                    <div data-visual className="bg-bg border-line rounded-xl border p-3 max-sm:w-28 max-sm:flex-none sm:px-4 sm:py-12">
                      <svg viewBox="0 0 200 120" role="img" aria-label={DIM_NAME[d][lang]} className="text-ink block w-full" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        {DIAGRAM[d]}
                      </svg>
                    </div>
                    <div className="sm:px-2 sm:pt-6 sm:pb-3">
                      <h3 className="text-xl leading-snug font-medium">{DIM_NAME[d][lang]}</h3>
                      <p className="text-soft mt-2 leading-[1.65]">{DIM_DESC[d][lang]}</p>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="closing screen">
        <div className="wrap">
          <div>
          <h2 className="h2">{UI.closeHead[lang]}</h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {UI.rules.map((r) => (
              <li key={r.en}>
                <Card className="h-full p-7 text-lg leading-[1.65]">{r[lang]}</Card>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" onClick={onStart} className="btn btn-primary btn-lg max-sm:w-full">
              {start}
            </button>
            <span className="text-muted">{UI.startMeta[lang]}</span>
          </div>
          <Consent lang={lang} className="text-muted mt-6 text-sm" />
          </div>
          <div className="border-line text-muted mt-16 flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t pt-6 text-sm">
            <p className="max-w-[56em] leading-[1.7]">
              {[UI.inspired[lang], fill(UI.edition[lang], { v: BENCH.version, d: BENCH.reviewedAt }) + (lang === 'zh' ? '。' : '.')].join(lang === 'zh' ? '' : ' ')}
            </p>
            <span className="flex items-center gap-6">
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center">
                {UI.source[lang]}
              </a>
              <button type="button" onClick={onDesignSystem} className="link min-h-11">
                {UI.designSystem[lang]}
              </button>
            </span>
          </div>
        </div>
      </footer>
    </>
  )
}
