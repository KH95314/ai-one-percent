import { describe, expect, it } from 'vitest'
import { buildAnchors, median } from './anchors'
import { BENCH, FRONTIER, MIN_SAMPLE, MIN_TAIL, isStale, reviewAgeDays } from './bench'
import calibration from './calibration.json'
import { DIM_VERDICT, PLAN, TIER, UI, aboutThem } from './copy'
import { ITEMS, KNOWLEDGE, QUESTIONS, UNSURE, type L } from './questions'
import {
  interpolate,
  computeResult,
  decodeAnswers,
  displacedQuarter,
  encodeAnswers,
  formatPct,
  logPosition,
  scoreToTopPct,
  modelTopPct,
  CALIBRATED,
  isCalibrated,
  FRONTIER_GATE_PCT,
  KNOWLEDGE_WEIGHT,
  ONE_PCT_GATE_PCT,
  meetsOnePct,
  scoreAtPct,
  scoreToMonths,
  tierFor,
} from './scoring'

const NO_KNOWLEDGE = KNOWLEDGE.map(() => null)
/** Behaviour answers only, the knowledge check left unanswered: scored on behaviour alone. */
const all = (level: number) => [...QUESTIONS.map(() => level), ...NO_KNOWLEDGE]
const withAnswers = (base: number, over: Record<string, number>) => [...QUESTIONS.map((q) => over[q.id] ?? base), ...NO_KNOWLEDGE]
/** A full sheet: every behaviour answer at `level`, the first `right` knowledge questions correct, the rest wrong. */
const wrongFor = (k: (typeof KNOWLEDGE)[number]) => (k.correct + 1) % 4
const sheet = (level: number, right: number, over: Record<string, number> = {}) => [
  ...QUESTIONS.map((q) => over[q.id] ?? level),
  ...KNOWLEDGE.map((k, i) => (i < right ? k.correct : wrongFor(k))),
]

describe('question bank', () => {
  it('has 17 behaviour questions, at least 3 per dimension', () => {
    expect(QUESTIONS).toHaveLength(17)
    const counts = new Map<string, number>()
    for (const q of QUESTIONS) counts.set(q.dim, (counts.get(q.dim) ?? 0) + 1)
    expect([...counts.values()]).toEqual([3, 4, 4, 3, 3])
  })

  it('shows every level exactly once, never in ascending order', () => {
    for (const q of QUESTIONS) {
      expect([...q.order].sort()).toEqual([0, 1, 2, 3, 4])
      expect(q.order.join('')).not.toBe('01234')
    }
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(17)
  })

  // The wording must not give the grading away: picking by length, without reading, gets nowhere.
  it('does not let the longest option stand in for the best one', () => {
    for (const lang of ['zh', 'en'] as const) {
      const longest = (opts: L[]) => opts.reduce((best, o, i) => (o[lang].length > opts[best][lang].length ? i : best), 0)
      const picks = QUESTIONS.map((q) => longest(q.options))
      expect(picks.filter((p) => p === 4).length).toBeLessThanOrEqual(5)
      expect(picks.filter((p) => p >= 3).length).toBeLessThanOrEqual(9)
      const known = KNOWLEDGE.map((k) => longest(k.options.slice(0, 4)))
      expect(known.filter((p, i) => p === KNOWLEDGE[i].correct).length).toBeLessThanOrEqual(2)
      for (const strategy of [longest, (opts: L[]) => opts.reduce((best, o, i) => (o[lang].length < opts[best][lang].length ? i : best), 0)]) {
        const sheetFor = [...QUESTIONS.map((q) => strategy(q.options)), ...KNOWLEDGE.map((k) => strategy(k.options.slice(0, 4)))]
        expect(computeResult(sheetFor).topPct).toBeGreaterThan(5)
      }
    }
  })

  it('is fully bilingual', () => {
    const check = (l: L) => {
      expect(l.zh.trim().length).toBeGreaterThan(0)
      expect(l.en.trim().length).toBeGreaterThan(0)
    }
    for (const q of ITEMS) {
      check(q.q)
      q.options.forEach(check)
    }
    KNOWLEDGE.forEach((k) => check(k.explain))
    Object.values(TIER).forEach((t) => (check(t.name), check(t.why)))
    Object.values(PLAN).forEach((bands) => bands.forEach((steps) => steps.forEach(check)))
    Object.values(UI).forEach((v) => (Array.isArray(v) ? v.forEach(check) : check(v)))
  })
})

// These pin the hand-set model. Once calibration.json holds real anchors the tiers follow the data instead.
describe.skipIf(CALIBRATED)('hand-set percentile model', () => {
  it('places the reference personas in the intended tiers', () => {
    expect(computeResult(all(0)).tier).toBe('spectator')
    expect(computeResult(all(1)).tier).toBe('chat')
    expect(computeResult(all(2)).tier).toBe('power')
    expect(computeResult(all(3)).tier).toBe('operator')
    expect(computeResult(all(4)).tier).toBe('frontier')
  })

  it('separates a daily chat user from a workflow rebuilder by more than 10×', () => {
    const chat = computeResult(all(1))
    const rebuilt = computeResult(all(3))
    expect(chat.topPct).toBeCloseTo(40, 0)
    expect(rebuilt.topPct).toBeLessThan(1)
    expect(chat.topPct / rebuilt.topPct).toBeGreaterThan(10)
    expect(computeResult(all(4)).topPct).toBeCloseTo(0.0001, 6)
  })

  it('keeps the frontier closed without early access', () => {
    const noAccess = computeResult(withAnswers(4, { source: 3 }))
    expect(noAccess.gated).toBe(true)
    expect(noAccess.topPct).toBeCloseTo(FRONTIER_GATE_PCT, 8)
    expect(noAccess.tier).toBe('architect')
    expect(computeResult(all(4)).gated).toBe(false)
  })

  it('clamps the score range', () => {
    expect(scoreToTopPct(-5)).toBeCloseTo(92, 8)
    expect(scoreToTopPct(140)).toBeCloseTo(0.0001, 8)
  })
})

describe('scoring model', () => {
  it('never gets worse when a single answer improves', () => {
    for (let level = 0; level < 4; level++) {
      const base = computeResult(all(level))
      QUESTIONS.forEach((q) => {
        const better = computeResult(withAnswers(level, { [q.id]: level + 1 }))
        expect(better.topPct).toBeLessThanOrEqual(base.topPct)
      })
    }
  })

  // Any sheet, contradictions and wrong knowledge answers included: one better answer never costs points.
  it('never gets worse when a single answer improves, on any sheet', () => {
    let seed = 20261220
    const rand = (n: number) => ((seed = (seed * 1664525 + 1013904223) >>> 0), seed % n)
    for (let run = 0; run < 400; run++) {
      const base = [...QUESTIONS.map(() => rand(5)), ...KNOWLEDGE.map(() => rand(5))]
      const before = computeResult(base)
      QUESTIONS.forEach((_, i) => {
        if (base[i] === 4) return
        const after = computeResult(base.map((v, j) => (j === i ? v + 1 : v)))
        expect(after.composite).toBeGreaterThanOrEqual(before.composite - 1e-9)
        expect(after.topPct).toBeLessThanOrEqual(before.topPct + 1e-12)
      })
    }
    // The pair that used to drop a grade: better verification, same knowledge answers.
    const [worse, better] = ['3332333333222222212444', '3332333333232222212444'].map((c) => computeResult(decodeAnswers(c)!))
    expect(better.composite).toBeGreaterThan(worse.composite)
  })

  it('maps score to percentile monotonically inside the stated range', () => {
    let prev = Infinity
    for (let s = 0; s <= 100; s++) {
      const p = scoreToTopPct(s)
      expect(p).toBeLessThanOrEqual(prev)
      expect(p).toBeGreaterThan(0)
      prev = p
    }
    for (let s = 1; s <= 100; s++) expect(modelTopPct(s)).toBeLessThan(modelTopPct(s - 1))
  })

  it('pulls the composite toward the weakest dimension', () => {
    const lopsided = computeResult(withAnswers(4, { verify: 0, fix: 0, taste: 0 }))
    expect(lopsided.weakest).toBe('evals')
    expect(lopsided.composite).toBeLessThan(lopsided.weighted)
    expect(lopsided.band).toBe('linear')
  })

  it('does not credit a claim that another answer contradicts', () => {
    const honest = computeResult(withAnswers(2, { parallel: 3, spend: 3, security: 3 }))
    const free = computeResult(withAnswers(2, { parallel: 3, spend: 0, security: 3 }))
    expect(honest.flags).toEqual([])
    expect(free.flags).toContain('swarmOnBudget')
    // The fleet counts for no more than one or two agents would: nothing is subtracted beyond that.
    expect(free.dims.workflow).toBe(computeResult(withAnswers(2, { spend: 0, security: 3 })).dims.workflow)
    expect(free.penalty).toBe(0)
    // A small paid plan is not a contradiction.
    expect(computeResult(withAnswers(2, { parallel: 3, spend: 1, security: 3 })).flags).toEqual([])

    expect(computeResult(withAnswers(2, { multiple: 4, verify: 0 })).flags).toContain('unmeasured')
    expect(computeResult(withAnswers(2, { parallel: 4, spend: 3, security: 1 })).flags).toContain('openDoor')
    expect(computeResult(withAnswers(1, { retest: 4, horizon: 4, source: 3 })).flags).toContain('theoryOnly')
  })

  it('reads time displacement behind, level and ahead', () => {
    expect(computeResult(all(1)).months).toBe(-36)
    expect(computeResult(all(3)).months).toBe(0)
    expect(computeResult(all(4)).months).toBe(15)
    expect(displacedQuarter(-24, new Date(2026, 11, 19))).toEqual({ year: 2024, quarter: 4 })
    expect(displacedQuarter(4, new Date(2026, 11, 19))).toEqual({ year: 2027, quarter: 2 })
    // Anchored to the edition, so a report reads the same whenever it is opened.
    expect(displacedQuarter(0)).toEqual({ year: Number(BENCH.reviewedAt.slice(0, 4)), quarter: Math.floor((Number(BENCH.reviewedAt.slice(5, 7)) - 1) / 3) + 1 })
  })
})

describe('knowledge check', () => {
  it('has 5 questions with a valid key and "not sure" shown last', () => {
    expect(KNOWLEDGE).toHaveLength(5)
    expect(new Set(ITEMS.map((q) => q.id)).size).toBe(22)
    for (const k of KNOWLEDGE) {
      expect([0, 1, 2, 3]).toContain(k.correct)
      expect([...k.order].sort()).toEqual([0, 1, 2, 3, 4])
      expect(k.order[4]).toBe(UNSURE)
      expect(k.order.join('')).not.toBe('01234')
    }
    // The right answer is not always in the same slot.
    expect(new Set(KNOWLEDGE.map((k) => k.order.indexOf(k.correct))).size).toBeGreaterThan(2)
  })

  it('blends knowledge into the composite at its stated weight', () => {
    const r = computeResult(sheet(2, 5))
    expect(r.knowledge).toMatchObject({ right: 5, score: 100 })
    expect(r.composite).toBeCloseTo((1 - KNOWLEDGE_WEIGHT) * r.behaviour + KNOWLEDGE_WEIGHT * 100, 8)
    expect(computeResult(sheet(2, 0)).composite).toBeCloseTo((1 - KNOWLEDGE_WEIGHT) * r.behaviour, 8)
  })

  it('scores "not sure" as a blind guess is worth, never above a right answer', () => {
    const unsure = computeResult([...QUESTIONS.map(() => 2), ...KNOWLEDGE.map(() => UNSURE)])
    expect(unsure.knowledge).toMatchObject({ right: 0, score: 25 })
    expect(unsure.knowledge!.marks).toEqual(KNOWLEDGE.map(() => 'unsure'))
    expect(computeResult(sheet(2, 0)).composite).toBeLessThan(unsure.composite)
    expect(unsure.composite).toBeLessThan(computeResult(sheet(2, 5)).composite)
  })

  it('never ranks someone lower for getting one more question right', () => {
    for (let level = 0; level <= 4; level++)
      for (let right = 0; right < 5; right++)
        expect(computeResult(sheet(level, right + 1)).topPct).toBeLessThanOrEqual(computeResult(sheet(level, right)).topPct)
  })

  it('never gives the length of an answer away: the right one is rarely the shortest or longest', () => {
    for (const lang of ['zh', 'en'] as const) {
      const tells = KNOWLEDGE.filter((k) => {
        const lengths = k.options.slice(0, 4).map((o) => o[lang].length)
        const mine = lengths[k.correct]
        const others = lengths.filter((_, i) => i !== k.correct)
        return mine < Math.min(...others) || mine > Math.max(...others)
      })
      expect(tells.map((k) => k.id), lang).toHaveLength(0)
    }
  })

  it('treats "not sure" no worse than guessing in the overclaim check', () => {
    // Two right and three "not sure" is worth 2.75 right answers on average: not an overclaim.
    const honest = [...QUESTIONS.map(() => 3), ...KNOWLEDGE.map((k, i) => (i < 2 ? k.correct : UNSURE))]
    expect(computeResult(honest).flags).not.toContain('overclaim')
    expect(computeResult(honest).composite).toBeGreaterThan(computeResult(sheet(3, 2)).composite)
  })

  it('deducts points when reported practice runs ahead of knowledge', () => {
    const over = computeResult(sheet(3, 2))
    expect(over.flags).toContain('overclaim')
    expect(over.penalty).toBe(5)
    expect(computeResult(sheet(3, 3)).flags).not.toContain('overclaim')
    expect(computeResult(sheet(1, 0)).flags).not.toContain('overclaim')
  })

  it('still opens links from earlier question sets, scoring only what was answered', () => {
    const first = decodeAnswers('222222222222222')!
    expect(first).toHaveLength(ITEMS.length)
    const old = computeResult(first)
    expect(old.knowledge).toBeNull()
    expect(old.partial).toBe(true)
    expect(old.composite).toBeCloseTo(45, 8)
    expect(first[ITEMS.findIndex((q) => q.id === 'triage')]).toBeNull()

    const second = decodeAnswers('22222222222222212001')!
    expect(computeResult(second).knowledge).toMatchObject({ right: 4 })
    expect(computeResult(second).partial).toBe(true)
    expect(decodeAnswers(encodeAnswers(second))).toEqual(second)

    expect(computeResult(sheet(2, 5)).partial).toBe(false)
    expect(() => computeResult([...all(2), 0])).toThrow()

    // The order of each earlier set, checked with a different digit in every dimension.
    const mixed = decodeAnswers('012340123401234')!
    const got = (id: string) => mixed[ITEMS.findIndex((q) => q.id === id)]
    expect([got('retest'), got('parallel'), got('recurring'), got('spend'), got('verify'), got('security')]).toEqual([0, 3, 0, 1, 4, 4])
  })

  it('rejects codes with gaps that no earlier question set explains', () => {
    const full = encodeAnswers(sheet(4, 0))
    // Dropping one knowledge answer must not drop the whole knowledge check.
    expect(decodeAnswers(full.slice(0, -1) + 'x')).toBeNull()
    expect(decodeAnswers('x' + full.slice(1))).toBeNull()
    expect(decodeAnswers('x'.repeat(ITEMS.length))).toBeNull()
    expect(decodeAnswers(123412341234123)).toBeNull()
    // An unanswered question never raises a contradiction flag.
    const noSpend = sheet(4, 5).map((v, i) => (ITEMS[i].id === 'spend' ? null : v))
    expect(computeResult(noSpend).flags).not.toContain('swarmOnBudget')
  })

  it('defines the top-1% gate as whole work handed over plus criteria set first', () => {
    expect(meetsOnePct({ parallel: 3, recurring: 0, verify: 3, multiple: 2 })).toBe(true)
    expect(meetsOnePct({ parallel: 1, recurring: 3, verify: 4, multiple: 4 })).toBe(true)
    expect(meetsOnePct({ parallel: 4, recurring: 4, verify: 2, multiple: 4 })).toBe(false)
    expect(meetsOnePct({ parallel: 2, recurring: 2, verify: 4, multiple: 4 })).toBe(false)
    expect(meetsOnePct({ parallel: NaN, recurring: NaN, verify: 4, multiple: 4 })).toBe(false)
    // Advanced practice that ships no more than before is not the 1%.
    expect(meetsOnePct({ parallel: 4, recurring: 4, verify: 4, multiple: 1 })).toBe(false)
    expect(computeResult(sheet(4, 5, { multiple: 0 })).band).toBe('linear')
  })

  // Pinned to the hand-set model: under calibration the same sheets may sit outside the 1% anyway.
  it.skipIf(CALIBRATED)('keeps the top 1% for people who hand whole work to agents and define the output first', () => {
    const inside = computeResult(sheet(3, 5))
    expect(inside.gatedOne).toBe(false)
    expect(inside.topPct).toBeLessThanOrEqual(1)
    const lacking: Record<string, number>[] = [{ verify: 2 }, { parallel: 2, recurring: 2 }, { multiple: 1 }]
    for (const missing of lacking) {
      const r = computeResult(sheet(4, 5, { ...missing, security: 4 }))
      expect(r.gatedOne).toBe(true)
      expect(r.topPct).toBe(ONE_PCT_GATE_PCT)
      expect(r.band).toBe('linear')
      // The time line claims no more than the gate allows.
      expect(r.months).toBeLessThanOrEqual(scoreToMonths(scoreAtPct(ONE_PCT_GATE_PCT)))
    }
    // One agent at a time is enough when the recurring work is delivered end to end.
    expect(computeResult(sheet(4, 5, { parallel: 2, security: 4 })).gatedOne).toBe(false)
    expect(computeResult(sheet(1, 2)).gatedOne).toBe(false)
    // Found in review: maximum practice with unchanged output was gated yet shown as months ahead.
    const codex = computeResult(decodeAnswers('4444444444444404412301')!)
    expect(codex.gatedOne).toBe(true)
    expect(codex.months).toBeLessThanOrEqual(scoreToMonths(scoreAtPct(ONE_PCT_GATE_PCT)))
  })

  it.skipIf(CALIBRATED)('places full-sheet personas in the intended tiers', () => {
    expect(computeResult(sheet(0, 0)).tier).toBe('spectator')
    expect(computeResult(sheet(1, 2)).tier).toBe('chat')
    expect(computeResult(sheet(2, 3)).tier).toBe('power')
    expect(computeResult(sheet(3, 4)).tier).toBe('operator')
    expect(computeResult(sheet(4, 5)).tier).toBe('frontier')
  })
})

describe('formatting and sharing', () => {
  it('speaks about the person, not to the viewer, on a shared report', () => {
    const texts = [...Object.values(DIM_VERDICT).flat(), UI.timeBehind, UI.timeNow, UI.timeAhead, UI.curveTitleShared, UI.them]
    for (const t of texts) {
      expect(aboutThem('zh', t.zh)).not.toMatch(/你/)
      expect(aboutThem('en', t.en)).not.toMatch(/\b(you|your|yourself)\b/i)
    }
    expect(aboutThem('en', 'Your picture of AI froze the last time it let you down.')).toBe('Their picture of AI froze the last time it let them down.')
    // "you" as a subject mid-sentence would come out as "them measured": keep it out of the copy.
    for (const t of Object.values(DIM_VERDICT).flat()) expect(aboutThem('en', t.en)).not.toMatch(/\bthem (?!down\b)\w+/)
  })

  it('formats percentiles without noise', () => {
    expect(formatPct(92)).toBe('92')
    expect(formatPct(34.4)).toBe('34')
    expect(formatPct(9.24)).toBe('9.2')
    expect(formatPct(1.4)).toBe('1.4')
    expect(formatPct(3.0)).toBe('3')
    expect(formatPct(0.9)).toBe('0.9')
    expect(formatPct(0.34)).toBe('0.34')
    expect(formatPct(0.1)).toBe('0.1')
    expect(formatPct(0.05)).toBe('0.05')
    expect(formatPct(0.002)).toBe('0.002')
    expect(formatPct(0.0008)).toBe('0.0008')
    expect(formatPct(0.0001)).toBe('0.0001')
  })

  it('never shows a number that contradicts the tier', () => {
    expect(formatPct(1.03)).toBe('1.1')
    expect(formatPct(1)).toBe('1')
    expect(formatPct(20.3)).toBe('21')
    expect(formatPct(5.04)).toBe('5.1')
    expect(formatPct(0.0502)).toBe('0.051')
    for (let p = 0.0001; p < 100; p *= 1.013) expect(tierFor(Number(formatPct(p)))).toBe(tierFor(p))
  })

  it('round-trips answers through the URL and rejects bad input', () => {
    const levels = ITEMS.map((_, i) => i % 5)
    expect(decodeAnswers(encodeAnswers(levels))).toEqual(levels)
    expect(decodeAnswers('0'.repeat(17))).toBeNull()
    expect(decodeAnswers('123')).toBeNull()
    expect(decodeAnswers('555555555555555')).toBeNull()
    expect(decodeAnswers('0123401234012345')).toBeNull()
    expect(decodeAnswers(null)).toBeNull()
  })

  it('positions the log axis from 100% to 0.0001%', () => {
    expect(logPosition(100)).toBe(0)
    expect(logPosition(1)).toBeCloseTo(1 / 3)
    expect(logPosition(0.0001)).toBeCloseTo(1)
  })
})

describe('calibration anchors', () => {
  const zeros = (k: number) => Array<number>(k).fill(0)

  it('follows the measured share where enough respondents reach a score', () => {
    const anchors = buildAnchors([...zeros(500), ...Array<number>(500).fill(60)], 0.5)
    expect(anchors).toHaveLength(101)
    expect(anchors[0]).toEqual([0, 100])
    expect(anchors[30][1]).toBeCloseTo(25, 6)
    expect(anchors[60][1]).toBeCloseTo(25, 6)
  })

  it('continues in the shape of the model, not flat, above the last well-supported score', () => {
    // 970 at zero, 30 at 53.25: nobody reaches 54.
    const anchors = buildAnchors([...zeros(970), ...Array<number>(MIN_TAIL).fill(53.25)], 0.15)
    const at = (s: number) => anchors[s][1]
    expect(at(53)).toBeCloseTo(0.45, 6)
    expect(at(60)).toBeLessThan(at(53))
    expect(at(60) / at(53)).toBeCloseTo(modelTopPct(60) / modelTopPct(53), 2)
    expect(at(70) / at(53)).toBeCloseTo(modelTopPct(70) / modelTopPct(53), 2)
    for (let s = 1; s <= 100; s++) {
      expect(at(s)).toBeLessThanOrEqual(at(s - 1))
      expect(at(s)).toBeGreaterThan(0)
    }
  })

  it('uses the model throughout when even the lowest scores are thinly held', () => {
    const anchors = buildAnchors([...zeros(5), 80, 90], 1)
    for (const s of [10, 45, 83, 98]) expect(anchors[s][1] / anchors[1][1]).toBeCloseTo(modelTopPct(s) / modelTopPct(1), 2)
  })

  it('returns an anchor exactly, so a score on a tier boundary lands in the tier', () => {
    // 900 at zero and 100 at 83, share 0.15: the last anchors come out as [99, 0.001414], [100, 0.0005].
    const tail: [number, number][] = [[0, 100], [99, 0.001414], [100, 0.0005]]
    expect(interpolate(tail, 100, true)).toBe(0.0005)
    expect(interpolate(tail, 99, true)).toBe(0.001414)
    expect(tierFor(interpolate(tail, 100, true))).toBe('frontier')
    expect(interpolate([[0, 100], [97, 0.0005], [98, 0.0005], [100, 0.0005]], 97.43229166666667, true)).toBe(0.0005)
    for (let s = 0; s <= 100; s++) expect(modelTopPct(s)).toBeGreaterThan(0)
  })

  it('takes the median of an even count as the mean of the middle two', () => {
    expect(median([...zeros(15), ...Array<number>(15).fill(100)])).toBe(50)
    expect(median([3, 1, 2])).toBe(2)
  })
})

describe('edition and frontier', () => {
  it('keeps every spend boundary away from the common plan prices', () => {
    const { basic, mid, high } = FRONTIER.spend
    const level = (usd: number) => (usd === 0 ? 0 : usd <= basic ? 1 : usd < mid ? 2 : usd <= high ? 3 : 4)
    // $20 and $21 were once a whole level apart; a few dollars round any plan must not matter.
    expect(level(21)).toBe(level(20))
    for (const plan of [20, 100, 200]) expect(level(plan + 10), `$${plan}`).toBe(level(plan - 10))
  })

  it('names the edition and review date in the expected formats', () => {
    expect(BENCH.version).toMatch(/^\d{4}\.(0[1-9]|1[0-2])(\.\d+)?$/)
    expect(Number.isNaN(new Date(BENCH.reviewedAt).getTime())).toBe(false)
    expect(BENCH.reviewedAt.slice(0, 7).replace('-', '.')).toBe(BENCH.version.slice(0, 7))
  })

  it('flags an edition that has gone unreviewed too long', () => {
    const reviewed = new Date(`${BENCH.reviewedAt}T00:00:00Z`)
    const later = (days: number) => new Date(reviewed.getTime() + days * 86_400_000)
    expect(reviewAgeDays(later(30))).toBe(30)
    expect(isStale(later(BENCH.reviewEveryDays))).toBe(false)
    expect(isStale(later(BENCH.reviewEveryDays + 1))).toBe(true)
  })

  it('writes the frontier values into the questions', () => {
    const text = (id: string) => {
      const q = QUESTIONS.find((x) => x.id === id)!
      return [q.q, ...q.options].map((l) => `${l.zh} ${l.en}`).join(' ')
    }
    expect(text('parallel')).toContain(`${FRONTIER.swarm} 個以上`)
    expect(text('parallel')).toContain(`${FRONTIER.fleet} to ${FRONTIER.swarm - 1} in parallel`)
    expect(text('waiting')).toContain(`${FRONTIER.longTaskMinutes} minutes`)
    expect(text('giveup')).toContain(`${FRONTIER.driftMinutes} 分鐘`)
    expect(text('multiple')).toContain(`${FRONTIER.lookbackMonths} months`)
    expect(text('spend')).toContain(FRONTIER.spend.high.toLocaleString('en-US'))
    for (const q of QUESTIONS) expect(text(q.id)).not.toMatch(/\$\{|undefined|NaN/)
  })

  it('keeps the default model until the sample is big enough', () => {
    const anchors: [number, number][] = [[0, 100], [50, 5], [100, 0.0001]]
    const cal = { version: BENCH.version, updatedAt: '2027-01-01', n: MIN_SAMPLE, sampleShare: 1, anchors }
    expect(isCalibrated(cal)).toBe(true)
    expect(isCalibrated({ ...cal, n: MIN_SAMPLE - 1 })).toBe(false)
    expect(isCalibrated({ ...cal, anchors: null })).toBe(false)
    expect(isCalibrated({ ...cal, version: '2026.09' })).toBe(false)
  })

  it('keeps calibration.json well formed', () => {
    expect(calibration.version).toMatch(/^\d{4}\.\d{2}(\.\d+)?$/)
    expect(calibration.sampleShare).toBeGreaterThan(0)
    expect(calibration.sampleShare).toBeLessThanOrEqual(1)
    const anchors = calibration.anchors as [number, number][] | null
    if (anchors === null) return
    expect(anchors[0][0]).toBe(0)
    expect(anchors[anchors.length - 1][0]).toBe(100)
    for (let i = 1; i < anchors.length; i++) {
      expect(anchors[i][0]).toBeGreaterThan(anchors[i - 1][0])
      expect(anchors[i][1]).toBeLessThanOrEqual(anchors[i - 1][1])
      expect(anchors[i][1]).toBeGreaterThan(0)
    }
  })
})
