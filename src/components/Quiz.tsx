import { useCallback, useEffect, useRef, useState } from 'react'
import { DIM_NAME, DIM_SHORT, UI, fill } from '../lib/copy'
import { DIMS, ITEMS, KNOWLEDGE, QUESTIONS, isKnowledge, type Lang, type Level } from '../lib/questions'
import { Consent } from './Consent'
import { Card } from './ui'

const LETTERS = ['A', 'B', 'C', 'D', 'E']
/** Long enough to see the answer register, short enough not to feel like a wait. */
const ADVANCE_MS = 240
const pad2 = (n: number) => String(n).padStart(2, '0')

interface Props {
  lang: Lang
  answers: (Level | null)[]
  onAnswer: (index: number, level: Level) => void
  onDone: () => void
}

export function Quiz({ lang, answers, onAnswer, onDone }: Props) {
  const firstOpen = answers.findIndex((a) => a === null)
  const [index, setIndex] = useState(firstOpen === -1 ? ITEMS.length - 1 : firstOpen)
  const timer = useRef<number | undefined>(undefined)
  const heading = useRef<HTMLHeadingElement>(null)
  const finishButton = useRef<HTMLButtonElement>(null)
  // The quiz opens on the rules, also when resuming: they decide how to answer. They stay in view
  // after that, under the buttons.
  const [briefing, setBriefing] = useState(() => answers.some((a) => a === null))
  const total = ITEMS.length
  const q = ITEMS[index]
  const answered = answers[index] !== null
  const isLast = index === total - 1
  const allDone = answers.every((a) => a !== null)
  const doneCount = answers.filter((a) => a !== null).length

  const go = useCallback(
    (to: number) => {
      window.clearTimeout(timer.current)
      setIndex(Math.max(0, Math.min(total - 1, to)))
    },
    [total],
  )

  const choose = useCallback(
    (slot: number) => {
      onAnswer(index, q.order[slot])
      window.clearTimeout(timer.current)
      if (!isLast) timer.current = window.setTimeout(() => setIndex((i) => Math.min(total - 1, i + 1)), ADVANCE_MS)
      // On the last question the next step is finishing: Enter should do that, not re-pick the answer.
      else window.setTimeout(() => finishButton.current?.focus())
    },
    [index, isLast, onAnswer, q, total],
  )

  const forward = useCallback(() => {
    if (!answered) return
    if (isLast) {
      if (allDone) onDone()
    } else go(index + 1)
  }, [allDone, answered, go, index, isLast, onDone])

  // Each new question takes the focus, so a screen reader reads it and no option starts out focused.
  useEffect(() => {
    if (!briefing) heading.current?.focus({ preventScroll: true })
  }, [index, briefing])

  useEffect(() => {
    if (briefing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      const el = document.activeElement
      // Up and down walk the options, as in any radio group, but only from the question or an
      // option: anywhere else they scroll the page as usual.
      const inQuestion = el === heading.current || (el instanceof HTMLElement && el.getAttribute('role') === 'radio')
      if ((k === 'arrowdown' || k === 'arrowup') && inQuestion) {
        const options = [...document.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
        const at = options.indexOf(el as HTMLButtonElement)
        const to = at === -1 ? (k === 'arrowdown' ? 0 : options.length - 1) : (at + (k === 'arrowdown' ? 1 : -1) + options.length) % options.length
        e.preventDefault()
        options[to]?.focus()
        return
      }
      const slot = k.length !== 1 ? -1 : '12345'.includes(k) ? Number(k) - 1 : 'abcde'.indexOf(k)
      if (slot >= 0 && slot < 5) {
        e.preventDefault()
        choose(slot)
      } else if (k === 'enter' || k === 'arrowright') {
        // Enter on a focused control does what that control does: on an answer, it picks that answer.
        if (k === 'enter' && (el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement)) return
        e.preventDefault()
        forward()
      } else if (k === 'arrowleft' || k === 'backspace') {
        e.preventDefault()
        go(index - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [briefing, choose, forward, go, index])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const cell = (i: number, compact: boolean) => {
    const done = answers[i] !== null
    const current = i === index
    const reachable = done || i === firstOpen || current
    return (
      <button
        key={i}
        type="button"
        disabled={!reachable}
        onClick={() => go(i)}
        aria-label={fill(UI.questionOf[lang], { n: i + 1, total })}
        aria-current={current ? 'step' : undefined}
        className={`flex flex-1 items-center justify-center font-mono text-[0.8125rem] transition-colors duration-150 disabled:cursor-default ${
          compact ? 'h-11' : 'h-11 rounded-lg'
        }`}
      >
        <span
          className={`flex w-full items-center justify-center ${compact ? 'h-1.5 rounded-full' : 'h-11 rounded-lg'} ${
            done ? 'bg-ink text-bg' : 'bg-line text-muted'
          } ${current ? 'outline-accent outline-2 outline-offset-2' : ''}`}
        >
          {compact ? '' : pad2(i + 1)}
        </span>
      </button>
    )
  }

  if (briefing)
    return (
      <main className="flow wrap pt-24 pb-16 lg:pt-36">
        <h1 className="h2">{UI.rulesTitle[lang]}</h1>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2">
          {UI.rules.map((r, i) => (
            <li key={r.en}>
              <Card className="flex h-full gap-5 p-6 sm:p-7">
                <span className="figure pt-1">{i + 1}</span>
                <span className="text-lg leading-[1.65]">{r[lang]}</span>
              </Card>
            </li>
          ))}
        </ol>
        <button type="button" autoFocus onClick={() => setBriefing(false)} className="btn btn-primary btn-lg mt-10 max-sm:w-full">
          {doneCount === 0 ? UI.rulesGo[lang] : fill(UI.rulesResume[lang], { n: index + 1 })}
        </button>
      </main>
    )

  return (
    <main className="flow wrap grid gap-6 pt-2 pb-12 lg:grid-cols-12 lg:gap-12 lg:pt-12">
      {/* Phone: one strip */}
      <nav aria-label={UI.progress[lang]} className="lg:hidden">
        <div className="flex gap-1">{ITEMS.map((_, i) => cell(i, true))}</div>
        <div className="label flex justify-between" aria-live="polite">
          <span>{fill(UI.questionOf[lang], { n: index + 1, total })}</span>
          <span>{Math.round((doneCount / total) * 100)}%</span>
        </div>
      </nav>

      {/* Desktop: status rail */}
      <aside className="hidden lg:col-span-4 lg:block xl:col-span-3">
        <Card className="sticky top-8 p-7">
          <span className="label">{UI.progress[lang]}</span>
          <p className="mt-3 flex items-baseline gap-2 leading-none" aria-live="polite" aria-label={fill(UI.questionOf[lang], { n: index + 1, total })}>
            <span className="display text-[4.5rem]">{pad2(index + 1)}</span>
            <span className="text-muted text-xl">/ {total}</span>
          </p>
          <nav aria-label={UI.progress[lang]} className="mt-7 space-y-2">
            {DIMS.map((d) => (
              <div key={d} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
                <span className={`text-[0.9375rem] ${!isKnowledge(q) && q.dim === d ? 'text-ink font-medium' : 'text-muted'}`}>{DIM_SHORT[d][lang]}</span>
                <div className="flex gap-2">{QUESTIONS.flatMap((x, i) => (x.dim === d ? [cell(i, false)] : []))}</div>
              </div>
            ))}
            <div className="pt-3">
              <span className={`text-[0.9375rem] ${isKnowledge(q) ? 'text-ink font-medium' : 'text-muted'}`}>{UI.knowledgeShort[lang]}</span>
              <div className="mt-2 flex gap-2">{KNOWLEDGE.map((_, c) => cell(QUESTIONS.length + c, false))}</div>
            </div>
          </nav>
          <div className="border-line mt-7 border-t pt-6">
            <div className="flex flex-wrap items-center gap-1.5">
              {['1–5', 'A–E', '↑↓', 'Enter', '←'].map((k) => (
                <kbd key={k} className="keycap">{k}</kbd>
              ))}
            </div>
            <p className="text-muted mt-3 text-sm leading-[1.6]">{UI.keys[lang]}</p>
          </div>
        </Card>
      </aside>

      <div className="flex min-h-[62svh] flex-col lg:col-span-8 xl:col-span-8 xl:col-start-5">
        <section className="flex-1">
          <p className="label">
            {isKnowledge(q) ? UI.knowledgeLabel[lang] : DIM_NAME[q.dim][lang]}
          </p>
          <h1 id="question" ref={heading} tabIndex={-1} className="mt-4 outline-none text-[1.625rem] leading-[1.35] font-medium tracking-[-0.01em] text-pretty sm:text-[2.125rem] xl:text-[2.5rem] xl:leading-[1.28]">
            {q.q[lang]}
          </h1>
          {/* The rule that matters on these five, where it is needed. */}
          {isKnowledge(q) && <p className="text-soft mt-4 leading-[1.6]">{UI.rules[3][lang]}</p>}

          <div role="radiogroup" aria-labelledby="question" className="mt-8 space-y-2.5 sm:mt-10">
            {q.order.map((level, slot) => (
              <button key={`${q.id}-${slot}`} type="button" role="radio" aria-checked={answers[index] === level} onClick={() => choose(slot)} className="option">
                <span className="key">{LETTERS[slot]}</span>
                <span className="pt-px text-[1.0625rem] leading-[1.55]">{q.options[level][lang]}</span>
              </button>
            ))}
          </div>
        </section>

        <footer className="mt-10 flex items-center justify-between gap-4">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="btn btn-secondary disabled:invisible">
            {UI.back[lang]}
          </button>
          <button ref={finishButton} type="button" onClick={forward} disabled={!answered || (isLast && !allDone)} className="btn btn-primary">
            {isLast ? UI.finish[lang] : UI.next[lang]}
          </button>
        </footer>
        {/* Before anything is sent: the notice and the way out sit beside the button that sends. */}
        {isLast && <Consent lang={lang} className="text-muted mt-6 text-sm" />}
        {/* The rules stay in view; on the knowledge questions the one that matters sits under the question. */}
        {!isKnowledge(q) && (
          <div className="border-line mt-10 border-t pt-5">
            <span className="label">{UI.rulesShort[lang]}</span>
            <ol className="text-muted mt-3 list-decimal space-y-1.5 ps-5 text-sm leading-[1.6]">
              {UI.rules.slice(0, 3).map((r) => (
                <li key={r.en}>{r[lang]}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </main>
  )
}
