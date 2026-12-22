import { useEffect, useMemo, useState } from 'react'
import { downloadCanvas, renderCard } from '../lib/card'
import { BAND_NAME, DIM_NAME, DIM_VERDICT, FLAG, GATED_NOTE, GATED_ONE_NOTE, PLAN, TIER, UI, aboutThem, fill, timeLine, verdictIndex } from '../lib/copy'
import { DIMS, KNOWLEDGE, QUESTIONS, type Lang } from '../lib/questions'
import { BENCH, MIN_SAMPLE, isStale, reviewAgeDays } from '../lib/bench'
import { CALIBRATED, CALIBRATION, RANK, computeResult, displacedQuarter, formatPct } from '../lib/scoring'
import { copy, homeUrl, shareText, shareUrl } from '../lib/share'
import { Consent } from './Consent'
import { LogChart } from './LogChart'
import { Pyramid } from './Pyramid'
import { Radar } from './Radar'
import { Bar, Card, Pill } from './ui'

/** Where the test lives, as printed on the card: host and path, no trailing slash. */
const siteLabel = () => (window.location.host + window.location.pathname).replace(/\/(index\.html)?$/, '')

interface Props {
  lang: Lang
  levels: (number | null)[]
  shared: boolean
  /** The edition the answers were given on. */
  answeredIn: string
  onRetake: () => void
}

/** Where someone sits in time: a track from four years behind to eighteen months ahead. */
function TimeTrack({ months, lang, shared }: { months: number; lang: Lang; shared: boolean }) {
  const min = -48
  const max = 18
  const at = (m: number) => `${((m - min) / (max - min)) * 100}%`
  const youAlign = months < -42 ? { left: 0 } : months > 12 ? { right: 0 } : { left: at(months), transform: 'translateX(-50%)' }
  return (
    <div className="relative mt-7 h-12" aria-hidden>
      <div className="bg-line absolute inset-x-0 top-[7px] h-px" />
      {[-48, -36, -24, -12, 12].map((m) => (
        <span key={m} className="bg-line absolute top-1 h-[7px] w-px" style={{ left: at(m) }} />
      ))}
      <div className="bg-accent absolute top-[6px] h-[3px] rounded-full" style={{ left: at(Math.min(0, months)), width: `${(Math.abs(months) / (max - min)) * 100}%` }} />
      <span className="bg-ink absolute top-0 h-[15px] w-px" style={{ left: at(0) }} />
      <span className="border-surface bg-accent absolute top-0 h-[15px] w-[15px] -translate-x-1/2 rounded-full border-[3px]" style={{ left: at(months) }} />
      <span className="figure absolute top-6 -translate-x-1/2" style={{ left: at(0) }}>
        {Math.abs(months) < 7 ? '' : UI.now[lang]}
      </span>
      <span className="text-accent absolute top-6 font-mono text-[0.8125rem]" style={youAlign}>
        {(shared ? UI.them : UI.you)[lang]}
      </span>
    </div>
  )
}

export function Result({ lang, levels, shared, answeredIn, onRetake }: Props) {
  const result = useMemo(() => computeResult(levels), [levels])
  const pct = formatPct(result.topPct)
  const tier = TIER[result.tier]
  // A shared report is read by someone who did not answer: it speaks about them, not to them.
  const them = (text: string) => (shared ? aboutThem(lang, text) : text)
  const time = them(timeLine(lang, result.months, displacedQuarter(result.months)))
  const url = shareUrl(levels, lang, answeredIn)
  const text = shareText(result, lang)
  const spread = result.dims[result.strongest] > result.dims[result.weakest]
  const [notice, setNotice] = useState<{ key: string; msg: string } | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  // The card as a file, made ahead of time: a phone only opens the share sheet if share() is
  // called straight from the tap, with no rendering awaited in between.
  const [cardFile, setCardFile] = useState<File | null>(null)
  const cautions = [
    ...(answeredIn !== BENCH.version ? [fill(UI.otherEdition[lang], { v: answeredIn, cur: BENCH.version })] : []),
    ...(isStale() ? [fill(UI.stale[lang], { days: reviewAgeDays() })] : []),
    ...(result.partial ? [UI.partial[lang]] : []),
  ]

  const flash = (key: string, msg: string) => {
    setNotice({ key, msg })
    window.setTimeout(() => setNotice((n) => (n?.key === key ? null : n)), 1800)
  }

  useEffect(() => {
    let live = true
    setCardFile(null)
    if (shared) return
    renderCard(result, lang, siteLabel()).then((c) => {
      if (!live) return
      setPreview(c.toDataURL('image/png'))
      c.toBlob((blob) => live && blob && setCardFile(new File([blob], `ai-one-percent-top-${formatPct(result.topPct)}.png`, { type: 'image/png' })), 'image/png')
    })
    return () => {
      live = false
    }
  }, [result, lang, shared])

  const onCopy = async (key: string, value: string) => flash(key, (await copy(value)) ? UI.copied[lang] : UI.copyFailed[lang])

  const onDownload = async () => {
    flash('png', UI.rendering[lang])
    const canvas = await renderCard(result, lang, siteLabel())
    await downloadCanvas(canvas, `ai-one-percent-top-${pct}.png`)
    flash('png', UI.downloaded[lang])
  }

  // Phones and some desktops hand the report to any app: the card image where the browser takes
  // files, otherwise the text. Either way the address sent is the test's own, never the result
  // link: this button is the way to share without the answers.
  const canShare = typeof navigator.share === 'function'
  const onShare = async () => {
    const withCard = (() => {
      try {
        return !!cardFile && !!navigator.canShare?.({ files: [cardFile] })
      } catch {
        return false
      }
    })()
    try {
      await navigator.share({ text, url: homeUrl(lang), ...(withCard ? { files: [cardFile!] } : {}) })
    } catch (e) {
      // Closing the share sheet is not an error. Anything else falls back to the clipboard.
      if ((e as Error)?.name === 'AbortError') return
      onCopy('share', `${text}\n${homeUrl(lang)}`)
    }
  }

  const label = (key: string, base: string) => (notice?.key === key ? notice.msg : base)
  const numSize = pct.length > 4 ? 'text-[4.5rem] sm:text-[7rem] xl:text-[9rem]' : 'text-[6rem] sm:text-[9rem] xl:text-[12rem]'
  const notes = [...result.flags.map((f) => FLAG[f][lang]), ...(result.gatedOne ? [GATED_ONE_NOTE[lang]] : []), ...(result.gated ? [GATED_NOTE[lang]] : [])]

  return (
    <main className="flow pb-24 lg:pb-32">
      {shared && (
        <div className="wrap pt-6">
          <Card className="flex flex-wrap items-center justify-between gap-3 !rounded-xl px-5 py-3">
            <p>{UI.sharedNotice[lang]}</p>
            <button type="button" onClick={onRetake} className="btn btn-primary">
              {UI.takeOwn[lang]}
            </button>
          </Card>
        </div>
      )}

      {cautions.length > 0 && (
        <div className="wrap pt-6">
          <Card className="text-soft space-y-1 !rounded-xl px-5 py-3">
            {cautions.map((c) => (
              <p key={c}>{c}</p>
            ))}
          </Card>
        </div>
      )}

      {/* Readout */}
      <section className="wrap grid items-end gap-10 pt-12 lg:grid-cols-12 lg:gap-12 lg:pt-20">
        <div data-enter className="lg:col-span-7">
          <p className="label">
            {UI.reportTitle[lang]}
            <span className="mx-2">/</span>
            {UI.estimate[lang]}
          </p>
          <p className="mt-5 flex items-baseline gap-x-4 leading-none font-medium" aria-label={`${UI.top[lang]} ${pct}%`}>
            <span aria-hidden className="text-[1.5rem] sm:text-[2.25rem]">{UI.top[lang]}</span>
            <span aria-hidden className={`display !leading-[0.9] ${numSize}`}>
              {pct}
              <span className="text-[0.45em]">%</span>
            </span>
          </p>
          <h1 className="display mt-8 text-[2.25rem] sm:text-[3.25rem]">{tier.name[lang]}</h1>
          <p className="mt-6 flex flex-wrap gap-2">
            <Pill accent>
              {UI.rank[lang]} {RANK[result.tier]}
            </Pill>
            <Pill>{BAND_NAME[result.band][lang]}</Pill>
            <Pill>
              {UI.composite[lang]} {result.composite.toFixed(1)} / 100
            </Pill>
          </p>
          <p className="text-muted mt-4 text-sm leading-[1.6]">{UI.estimateNote[lang]}</p>
        </div>

        <Card className="p-7 sm:p-8 lg:col-span-5">
          <h2 className="label">{UI.timeTitle[lang]}</h2>
          <p className="mt-3 flex items-baseline gap-2 leading-none font-medium">
            <span className="display text-[4rem] sm:text-[4.75rem]">
              {result.months > 0 ? '+' : result.months < 0 ? '−' : '±'}
              {Math.abs(result.months)}
            </span>
            <span className="text-soft text-lg">{fill(UI.months[lang], { m: '' }).trim()}</span>
          </p>
          <TimeTrack months={result.months} lang={lang} shared={shared} />
          <p className="mt-3 text-lg leading-[1.6]">{time}</p>
        </Card>
      </section>

      {/* Curve */}
      <section className="wrap pt-24 lg:pt-32">
        <h2 className="h2">{(shared ? UI.curveTitleShared : UI.curveTitle)[lang]}</h2>
        <Card className="mt-10 p-5 sm:p-8">
          <LogChart lang={lang} topPct={result.topPct} shared={shared} />
        </Card>
        <p className="text-muted mt-4">{UI.scaleCaption[lang]}</p>
      </section>

      {/* Dimensions */}
      <section className="wrap pt-24 lg:pt-32">
        <h2 className="h2">{UI.dimsTitle[lang]}</h2>
        <div className="mt-10 grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <Card className="p-6 sm:p-8 lg:col-span-5">
            <Radar lang={lang} dims={result.dims} weakest={spread ? result.weakest : undefined} />
          </Card>
          <ul className="border-line border-t lg:col-span-7">
            {DIMS.map((d) => {
              const score = Math.round(result.dims[d])
              const weak = spread && d === result.weakest
              const strong = spread && d === result.strongest && DIMS.filter((o) => result.dims[o] === result.dims[d]).length === 1
              return (
                <li key={d} className="border-line border-b py-5">
                  <div className="flex items-center justify-between gap-4">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-medium">
                      {DIM_NAME[d][lang]}
                      {weak && <Pill accent>{UI.weakest[lang]}</Pill>}
                      {strong && <Pill>{UI.strongest[lang]}</Pill>}
                    </p>
                    <p className={`text-2xl leading-none font-medium ${weak ? 'text-accent' : ''}`}>{score}</p>
                  </div>
                  <div className="mt-3">
                    <Bar value={score} accent={weak} />
                  </div>
                  <p className="text-soft mt-3 leading-[1.6]">{them(DIM_VERDICT[d][verdictIndex(result.dims[d])][lang])}</p>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* Knowledge check */}
      {result.knowledge && (
        <section className="wrap pt-24 lg:pt-32">
          <h2 className="h2">
            {UI.knowledgeTitle[lang]}{' '}
            <span className="text-muted">{fill(UI.knowledgeScore[lang], { n: result.knowledge.right, total: KNOWLEDGE.length })}</span>
          </h2>
          <p className="text-soft mt-4 max-w-[40em] leading-[1.7]">{shared ? UI.sharedKnowledge[lang] : UI.knowledgeSub[lang]}</p>
          {/* Someone else's report never shows the questions, the answer key or what they got wrong. */}
          {!shared && (
          <ol className="border-line mt-10 border-t">
            {KNOWLEDGE.map((k, i) => {
              const mark = result.knowledge!.marks[i]
              const chosen = levels[QUESTIONS.length + i]!
              return (
                <li key={k.id} className="border-line grid gap-x-12 gap-y-4 border-b py-6 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <p className="flex flex-wrap items-center gap-3">
                      <Pill accent={mark === 'wrong'}>{UI[mark === 'right' ? 'markRight' : mark === 'wrong' ? 'markWrong' : 'markUnsure'][lang]}</Pill>
                    </p>
                    <h3 className="mt-3 text-lg leading-[1.55] font-medium text-pretty">{k.q[lang]}</h3>
                    {mark === 'wrong' && (
                      <p className="text-soft mt-3 leading-[1.6]">
                        {UI.yourAnswer[lang]}
                        {lang === 'zh' ? '：' : ': '}
                        {k.options[chosen][lang]}
                      </p>
                    )}
                    <p className="mt-2 leading-[1.6]">
                      <span className="text-soft">
                        {UI.correctAnswer[lang]}
                        {lang === 'zh' ? '：' : ': '}
                      </span>
                      {k.options[k.correct][lang]}
                    </p>
                  </div>
                  <p className="text-soft leading-[1.7] lg:col-span-5">{k.explain[lang]}</p>
                </li>
              )
            })}
          </ol>
          )}
        </section>
      )}

      {shared && (
        <section className="wrap pt-24 lg:pt-32">
          <Pyramid topPct={result.topPct} tier={result.tier} lang={lang} shared />
          <Card className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 p-8 sm:p-12">
            <h2 className="h2">{UI.sharedCta[lang]}</h2>
            <button type="button" onClick={onRetake} className="btn btn-primary btn-lg max-sm:w-full">
              {UI.takeOwn[lang]}
            </button>
          </Card>
        </section>
      )}

      {/* The diagnosis, plan and share block speak to the person who answered: not shown on a shared report. */}
      {!shared && (
      <>
      {/* Diagnosis */}
      <section className="wrap grid gap-10 pt-24 lg:grid-cols-12 lg:gap-12 lg:pt-32">
        <div className="lg:col-span-7">
          <h2 className="h2">{UI.whyTitle[lang]}</h2>
          <p className="mt-8 max-w-[31em] text-[1.25rem] leading-[1.8] text-pretty sm:text-[1.375rem]">{tier.why[lang]}</p>
        </div>
        <Card className="self-start p-7 sm:p-8 lg:col-span-5">
          <h3 className="label">{UI.flagsTitle[lang]}</h3>
          {notes.length ? (
            <ul className="mt-4 space-y-4 leading-[1.7]">
              {notes.map((n) => (
                <li key={n} className="flex gap-3">
                  <span aria-hidden className="bg-accent mt-[0.65em] h-1.5 w-1.5 flex-none rounded-full" />
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-soft mt-4 leading-[1.7]">{UI.clean[lang]}</p>
          )}
        </Card>
      </section>

      {/* 30-day plan */}
      <section className="wrap pt-24 lg:pt-32">
        <h2 className="h2">
          {UI.planTitle[lang]} <span className="text-muted">{fill(UI[spread ? 'planFor' : 'planTie'][lang], { d: DIM_NAME[result.weakest][lang] })}</span>
        </h2>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLAN[result.weakest][verdictIndex(result.dims[result.weakest])].map((step, i) => (
            <li key={step.en}>
              <Card className="h-full p-6">
                <p className="figure">{fill(UI.week[lang], { n: i + 1 })}</p>
                <p className="mt-6 text-[1.0625rem] leading-[1.7]">{step[lang]}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {/* Share */}
      <section className="wrap pt-24 lg:pt-32">
        <h2 className="h2">{UI.shareTitle[lang]}</h2>
        <Pyramid topPct={result.topPct} tier={result.tier} lang={lang} shared={false} />
        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="border-line bg-surface aspect-[1200/630] w-full overflow-hidden rounded-[20px] border lg:col-span-7">
            {preview && <img src={preview} alt={lang === 'zh' ? `${UI.reportTitle[lang]}：${UI.top[lang]} ${pct}%，${tier.name[lang]}` : `${UI.reportTitle[lang]}: ${UI.top[lang]} ${pct}%, ${tier.name[lang]}`} className="h-full w-full" />}
          </div>
          <div className="lg:col-span-5">
            <p className="text-lg leading-[1.7] whitespace-pre-line select-all">{text}</p>
            <p className="text-soft mt-4 leading-[1.7]">{UI.shareNote[lang]}</p>
            <div className="mt-7 flex flex-wrap gap-2.5" aria-live="polite">
              {canShare && (
                <button type="button" className="btn btn-primary max-sm:w-full" onClick={onShare}>
                  {label('share', UI.shareNative[lang])}
                </button>
              )}
              <button type="button" className={`btn max-sm:w-full ${canShare ? 'btn-secondary' : 'btn-primary'}`} onClick={onDownload}>
                {label('png', UI.downloadPng[lang])}
              </button>
              <button type="button" className="btn btn-secondary max-sm:w-full" onClick={() => onCopy('text', `${text}\n${url}`)}>
                {label('text', UI.copyText[lang])}
              </button>
              <button type="button" className="btn btn-secondary max-sm:w-full" onClick={() => onCopy('link', url)}>
                {label('link', UI.copyLink[lang])}
              </button>
              <a className="btn btn-secondary max-sm:w-full" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}>
                {UI.shareX[lang]}
              </a>
              <a className="btn btn-secondary max-sm:w-full" target="_blank" rel="noreferrer" href={`https://www.threads.net/intent/post?text=${encodeURIComponent(`${text}\n${url}`)}`}>
                {UI.shareThreads[lang]}
              </a>
              <a className="btn btn-secondary max-sm:w-full" target="_blank" rel="noreferrer" href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}>
                {UI.shareLine[lang]}
              </a>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      <section className="wrap pt-24">
        <details className="border-line border-y py-5">
          <summary className="cursor-pointer text-lg font-medium">{UI.methodTitle[lang]}</summary>
          <p className="text-soft mt-4 max-w-[56em] leading-[1.8]">{UI.method[lang]}</p>
          <p className="text-soft mt-3 max-w-[56em] leading-[1.8]">
            {CALIBRATED
              ? fill(UI.sourceData[lang], { n: CALIBRATION.n.toLocaleString('en-US'), d: CALIBRATION.updatedAt ?? '' })
              : CALIBRATION.version === BENCH.version && CALIBRATION.n > 0
                ? fill(UI.sourceCollecting[lang], { n: CALIBRATION.n.toLocaleString('en-US'), min: MIN_SAMPLE.toLocaleString('en-US') })
                : UI.sourceModel[lang]}
          </p>
          <p className="figure mt-3">{fill(UI.edition[lang], { v: BENCH.version, d: BENCH.reviewedAt })}</p>
          <Consent lang={lang} className="text-soft mt-4" />
          <p className="text-soft mt-3 max-w-[56em] leading-[1.8]">{UI.inspired[lang]}</p>
        </details>
        {!shared && (
          <button type="button" onClick={onRetake} className="btn btn-secondary mt-8">
            {UI.retake[lang]}
          </button>
        )}
      </section>
    </main>
  )
}
