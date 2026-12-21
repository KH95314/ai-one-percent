import { useCallback, useEffect, useState } from 'react'
import { DesignSystem } from './components/DesignSystem'
import { Intro } from './components/Intro'
import { Quiz } from './components/Quiz'
import { Result } from './components/Result'
import { Card } from './components/ui'
import { BENCH, REPO_URL, SITE_URL } from './lib/bench'
import { UI } from './lib/copy'
import { ITEMS, type Lang, type Level } from './lib/questions'
import { decodeAnswers, encodeAnswers, fromEarlier } from './lib/scoring'
import { store } from './lib/storage'
import { submitAnswers } from './lib/telemetry'

type Phase = 'intro' | 'quiz' | 'result'
type Answers = (Level | null)[]

const EMPTY: Answers = ITEMS.map(() => null)
const STORE = { answers: 'aip.answers', lang: 'aip.lang', version: 'aip.version', fresh: 'aip.fresh' }
/** An edition: year and month, and a revision when one month has more than one (2026.12.2). */
const VERSION_RE = /^\d{4}\.(0[1-9]|1[0-2])(\.\d+)?$/

const complete = (a: Answers): a is Level[] => a.every((v) => v !== null)
const savedVersion = () => {
  const v = store.get(STORE.version)
  return v && VERSION_RE.test(v) ? v : BENCH.version
}

function loadAnswers(): Answers {
  let sheet = EMPTY
  try {
    const raw = JSON.parse(store.get(STORE.answers) ?? 'null')
    if (Array.isArray(raw) && raw.every((v) => v === null || [0, 1, 2, 3, 4].includes(v))) {
      // Saved under an earlier question set: keep the answers and ask only the new questions.
      sheet = raw.length === ITEMS.length ? raw : (fromEarlier(raw) ?? EMPTY)
      // Answers carried over from an earlier question set are not a fresh attempt: never sent for calibration.
      if (raw.length !== ITEMS.length) store.remove(STORE.fresh)
    }
  } catch {
    /* fall through to a blank sheet */
  }
  // A half-finished sheet from another edition is dropped: finishing it would mix two editions
  // in one result. A finished one is kept and shown as that edition's report.
  return savedVersion() !== BENCH.version && !complete(sheet) ? EMPTY : sheet
}

function initialLang(): Lang {
  const fromUrl = new URLSearchParams(window.location.search).get('lang')
  if (fromUrl === 'en' || fromUrl === 'zh') return fromUrl
  const stored = store.get(STORE.lang)
  if (stored === 'en' || stored === 'zh') return stored
  // First visit: follow the browser. Chinese readers get Chinese, everyone else English.
  return (navigator.language ?? '').toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

/**
 * The result link in the address, if any. A link that is present but cannot be read (cut short,
 * mistyped, an edition that does not exist) is reported as broken, never quietly replaced by
 * whatever this browser has saved.
 */
function readLink(): { answers: Answers | null; broken: boolean } {
  const query = new URLSearchParams(window.location.search)
  const r = query.get('r')
  const v = query.get('v')
  if (r === null) return { answers: null, broken: false }
  const answers = decodeAnswers(r)
  // Every link that carries an edition was made with the full question set; a shorter code is a cut-off link.
  const cut = v !== null && r.length !== ITEMS.length
  if (!answers || cut || (v !== null && !VERSION_RE.test(v))) return { answers: null, broken: true }
  return { answers, broken: false }
}

function setQuery(r: string | null, version: string = BENCH.version) {
  const url = new URL(window.location.href)
  if (r) {
    url.searchParams.set('r', r)
    url.searchParams.set('v', version)
  } else {
    url.searchParams.delete('r')
    url.searchParams.delete('v')
  }
  window.history.replaceState(null, '', url)
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const [answers, setAnswers] = useState<Answers>(loadAnswers)
  const [broken, setBroken] = useState(() => readLink().broken)
  // A result link from someone else: shown as their report until the visitor starts their own.
  const [shared, setShared] = useState<Answers | null>(() => {
    const query = new URLSearchParams(window.location.search)
    const fromUrl = readLink().answers
    const own = loadAnswers()
    // The visitor's own report only when both the answers and the edition match what is saved.
    const mine = fromUrl && complete(own) && encodeAnswers(own) === encodeAnswers(fromUrl) && (query.get('v') ?? savedVersion()) === savedVersion()
    return fromUrl && !mine ? fromUrl : null
  })
  const [phase, setPhase] = useState<Phase>(() => (shared || (complete(answers) && !broken) ? 'result' : 'intro'))
  // The edition the shown answers were given under. Links before versioning carry none: treat them as current.
  const [answeredIn, setAnsweredIn] = useState<string>(() => {
    if (!shared) return savedVersion()
    const raw = new URLSearchParams(window.location.search).get('v')
    return raw && VERSION_RE.test(raw) ? raw : BENCH.version
  })

  // True when the sheet in progress was started blank on the current edition, in this browser.
  const [fresh, setFresh] = useState(() => store.get(STORE.fresh) === BENCH.version)

  // A broken link is taken out of the address once it has been reported.
  useEffect(() => {
    if (broken) setQuery(null)
  }, [broken])

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'
    // The English page's own address is /en/, so search engines keep the two languages apart.
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', lang === 'en' ? `${SITE_URL}en/` : SITE_URL)
    document.title = `${UI.title[lang]}${lang === 'zh' ? '｜' : ' | '}${UI.tagline[lang]}`
  }, [lang])

  // Only a choice the visitor made is remembered: a link's ?lang= must not change their preference.
  const switchLang = () => {
    const next: Lang = lang === 'zh' ? 'en' : 'zh'
    store.set(STORE.lang, next)
    setLang(next)
    // The choice now lives in storage: a ?lang= left in the address would undo it on reload.
    const url = new URL(window.location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang')
      window.history.replaceState(null, '', url)
    }
  }

  useEffect(() => {
    store.set(STORE.answers, JSON.stringify(answers))
  }, [answers])

  useEffect(() => {
    if (phase === 'result' && !shared && complete(answers)) setQuery(encodeAnswers(answers), answeredIn)
    window.scrollTo(0, 0)
  }, [phase, shared, answers, answeredIn])

  const onAnswer = useCallback((i: number, level: Level) => {
    setAnswers((prev) => prev.map((v, j) => (j === i ? level : v)))
  }, [])

  // Only a sheet started blank on the current edition is sent for calibration. Anything whose
  // origin is unknown (saved before this marker, or carried over from an earlier question set) is not.
  const onDone = useCallback(() => {
    if (complete(answers) && answeredIn === BENCH.version && fresh) void submitAnswers(answers, lang)
    setPhase('result')
  }, [answers, lang, answeredIn, fresh])

  const startFresh = () => {
    store.set(STORE.version, BENCH.version)
    store.set(STORE.fresh, BENCH.version)
    setFresh(true)
  }

  /** A blank sheet on the current edition. */
  const restart = () => {
    startFresh()
    setAnsweredIn(BENCH.version)
    setShared(null)
    setBroken(false)
    setAnswers(EMPTY)
    setQuery(null)
    setPhase('quiz')
  }

  /** Leave someone else's report for the visitor's own sheet, keeping whatever they had saved. */
  const leaveShared = (to: Phase) => {
    setBroken(false)
    setAnsweredIn(savedVersion())
    setShared(null)
    setQuery(null)
    setPhase(to)
  }

  /** Open the visitor's own sheet: the report if it is finished, the quiz where they left off if not. */
  const openOwn = () => {
    if (complete(answers)) return leaveShared('result')
    // Nothing saved yet, or a half-finished sheet (always the current edition: see loadAnswers).
    if (answers.every((a) => a === null)) startFresh()
    leaveShared('quiz')
  }

  const goHome = () => leaveShared('intro')

  const [ds, setDs] = useState(() => new URLSearchParams(window.location.search).has('ds'))
  const toggleDs = () => (setDs((v) => !v), window.scrollTo(0, 0))
  const levels = shared ?? (complete(answers) ? answers : null)

  return (
    <>
      <header className="nav">
        <div className="wrap flex h-full items-center justify-between gap-4">
          <button type="button" onClick={goHome} className="flex min-h-11 min-w-0 items-center gap-3 text-left">
            <span aria-hidden className="bg-accent h-3 w-3 flex-none rounded-full" />
            <span className="truncate text-[1.0625rem] font-medium">{UI.title[lang]}</span>
          </button>
          <button type="button" onClick={switchLang} aria-label={UI.langLabel[lang]} className="btn btn-secondary flex-none !px-4">
            {UI.lang[lang]}
          </button>
        </div>
      </header>

      {broken && !ds && phase === 'intro' && (
        <div className="fixed inset-x-0 top-[64px] z-30 sm:top-[84px]" role="alert">
          <Card className="wrap flex flex-wrap items-center justify-between gap-3 !rounded-xl px-5 py-3">
            <p>{UI.brokenLink[lang]}</p>
            <button type="button" onClick={() => setBroken(false)} className="btn btn-secondary">
              {UI.dismiss[lang]}
            </button>
          </Card>
        </div>
      )}
      {ds && <DesignSystem lang={lang} onBack={() => setDs(false)} />}
      {!ds && phase === 'intro' && (
        <Intro lang={lang} hasProgress={answers.some((a) => a !== null) && !complete(answers)} hasResult={complete(answers)} onStart={openOwn} onDesignSystem={toggleDs} />
      )}
      {!ds && phase === 'quiz' && <Quiz lang={lang} answers={answers} onAnswer={onAnswer} onDone={onDone} />}
      {!ds && phase === 'result' && levels && <Result lang={lang} levels={levels} shared={!!shared} answeredIn={answeredIn} onRetake={shared ? openOwn : restart} />}

      {(ds || phase !== 'intro') && (
        <footer className="wrap">
          <div className="border-line text-muted flex min-h-16 items-center justify-between gap-4 border-t text-sm">
            <span>
              {UI.title[lang]} <span className="font-mono text-[0.8125rem]">{BENCH.version}</span>
            </span>
            <span className="flex items-center gap-6">
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center">
                {UI.source[lang]}
              </a>
              <button type="button" onClick={toggleDs} className="link min-h-11">
                {ds ? UI.backHome[lang] : UI.designSystem[lang]}
              </button>
            </span>
          </div>
        </footer>
      )}
    </>
  )
}
