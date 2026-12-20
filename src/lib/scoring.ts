import { BENCH, MIN_SAMPLE } from './bench'
import calibration from './calibration.json'
import { DIMS, ITEMS, KNOWLEDGE, QUESTIONS, UNSURE, type DimId, type Level } from './questions'

/** Points for answer levels 0–4. Convex on purpose: the jump from "uses AI" to "delegates to AI" is worth the most. */
export const POINTS: readonly number[] = [0, 20, 45, 75, 100]

/** Workflow and evals carry the most weight: they are what separates linear from compounding output. */
export const WEIGHTS: Record<DimId, number> = {
  frontier: 0.15,
  workflow: 0.25,
  leverage: 0.15,
  evals: 0.25,
  output: 0.2,
}

/** Share of the composite taken from the weakest dimension (weakest-link term). */
const WEAKEST_LINK = 0.25

/** Share of the composite taken from the knowledge check; the behaviour questions carry the rest. */
export const KNOWLEDGE_WEIGHT = 0.15
/**
 * Points per knowledge answer. "Not sure" earns what a blind guess among four earns on average,
 * so in knowledge points guessing gains nothing. (The overclaim deduction counts right answers,
 * so a lucky guess can still clear it.)
 */
export const KNOWLEDGE_POINTS = { right: 100, unsure: 25, wrong: 0 } as const
export type Mark = keyof typeof KNOWLEDGE_POINTS

export const markFor = (index: number, answer: number): Mark =>
  answer === KNOWLEDGE[index].correct ? 'right' : answer === UNSURE ? 'unsure' : 'wrong'

/**
 * Composite score → "top X%" of knowledge workers. Interpolated on a log scale.
 * These anchors are a calibrated model, not survey data: all "chat window" answers
 * land near Top 40%, all "delegates with criteria" answers near Top 1%.
 */
export const MODEL_PCT_ANCHORS: [number, number][] = [
  [0, 92],
  [10, 65],
  [20, 40],
  [33, 22],
  [45, 10],
  [58, 4],
  [68, 1.8],
  [75, 0.9],
  [83, 0.3],
  [90, 0.05],
  [95, 0.005],
  [98, 0.0008],
  [100, 0.0001],
]

/** Composite score → months ahead of (+) or behind (−) today's mainstream frontier practice. */
const MONTH_ANCHORS: [number, number][] = [
  [0, -48],
  [20, -36],
  [33, -24],
  [45, -15],
  [58, -8],
  [68, -4],
  [75, 0],
  [83, 4],
  [90, 8],
  [100, 15],
]

export type TierId = 'spectator' | 'chat' | 'power' | 'rebuilder' | 'operator' | 'architect' | 'frontier'
export type BandId = 'linear' | 'exponential' | 'frontier'
export type FlagId = 'swarmOnBudget' | 'unmeasured' | 'openDoor' | 'theoryOnly' | 'overclaim'

export const FLAG_PENALTY: Record<FlagId, number> = {
  swarmOnBudget: 5,
  unmeasured: 5,
  openDoor: 4,
  theoryOnly: 0,
  overclaim: 5,
}

export interface Result {
  dims: Record<DimId, number>
  weighted: number
  /** Score from the behaviour questions alone, before deductions. */
  behaviour: number
  /** The knowledge check. Null for a 15-digit link from before it existed. */
  knowledge: { marks: Mark[]; right: number; score: number } | null
  penalty: number
  composite: number
  topPct: number
  tier: TierId
  band: BandId
  months: number
  flags: FlagId[]
  weakest: DimId
  strongest: DimId
  /** True when the score would reach the frontier band but the early-access answer does not support it. */
  gated: boolean
  /** True when the score would reach the top 1% but the two behaviours that define it are missing. */
  gatedOne: boolean
  /** True when some behaviour questions were never asked (a link from an earlier question set). */
  partial: boolean
}

/** One entry per item in ITEMS. Null: not answered, which only happens in links from an earlier question set. */
export type Sheet = readonly (number | null)[]

export function interpolate(anchors: [number, number][], x: number, log: boolean): number {
  const c = Math.min(Math.max(x, anchors[0][0]), anchors[anchors.length - 1][0])
  // On an anchor, return its value exactly: exp(log(y)) can be off by one bit, enough to cross a tier boundary.
  const exact = anchors.find(([ax]) => ax === c)
  if (exact) return exact[1]
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0] = anchors[i - 1]
    const [x1, y1] = anchors[i]
    if (c <= x1) {
      if (y0 === y1) return y0
      const t = (c - x0) / (x1 - x0)
      return log ? Math.exp(Math.log(y0) + t * (Math.log(y1) - Math.log(y0))) : y0 + t * (y1 - y0)
    }
  }
  return anchors[anchors.length - 1][1]
}

/**
 * Where the percentile comes from. `scripts/calibrate.ts` writes calibration.json from real
 * answers; until it holds anchors for this edition, the hand-set model above is used.
 */
export interface Calibration {
  version: string
  updatedAt: string | null
  n: number
  sampleShare: number
  anchors: [number, number][] | null
}

const CAL = calibration as Calibration
/** Real anchors are used only for this edition and only once the sample is big enough; otherwise the model. */
export const isCalibrated = (cal: Calibration, version: string = BENCH.version) =>
  cal.version === version && cal.n >= MIN_SAMPLE && Array.isArray(cal.anchors) && cal.anchors.length >= 2
export const CALIBRATED = isCalibrated(CAL)
export const CALIBRATION: Calibration = CAL
const PCT_ANCHORS = CALIBRATED ? CAL.anchors! : MODEL_PCT_ANCHORS

export const scoreToTopPct = (score: number) => interpolate(PCT_ANCHORS, score, true)
export const modelTopPct = (score: number) => interpolate(MODEL_PCT_ANCHORS, score, true)
export const scoreToMonths = (score: number) => Math.round(interpolate(MONTH_ANCHORS, score, false))

export function tierFor(topPct: number): TierId {
  if (topPct > 50) return 'spectator'
  if (topPct > 20) return 'chat'
  if (topPct > 5) return 'power'
  if (topPct > 1) return 'rebuilder'
  if (topPct > 0.05) return 'operator'
  if (topPct > 0.0005) return 'architect'
  return 'frontier'
}

export function bandFor(topPct: number): BandId {
  if (topPct > 1) return 'linear'
  if (topPct > 0.0005) return 'exponential'
  return 'frontier'
}

/** Without real early access the result cannot go below this, however the other answers look. */
export const FRONTIER_GATE_PCT = 0.002

/**
 * The top 1% is defined by behaviour, not by total score. Studies of the most advanced users keep
 * finding the same two things: whole pieces of work handed to agents with the person reviewing
 * (Wharton; Microsoft's 2026 Work Trend Index) and the output defined before it is generated
 * (KPMG and UT Austin, 2026). Without both, a result stops just outside the 1%.
 *
 * Handing work over counts either way: several agents at once, or one recurring piece of work
 * delivered end to end. The second keeps the 1% open to work that has no use for a fleet.
 */
export const ONE_PCT_GATE_PCT = 1.1
export const meetsOnePct = (a: { parallel: number; recurring: number; verify: number }) =>
  (a.parallel >= 3 || a.recurring >= 3) && a.verify >= 3

export function computeResult(levels: Sheet): Result {
  if (levels.length !== ITEMS.length) throw new Error('answer count mismatch')
  // NaN for an unanswered question: every comparison with it is false, so it never raises a flag.
  const at = (id: string) => levels[QUESTIONS.findIndex((q) => q.id === id)] ?? NaN

  const dims = {} as Record<DimId, number>
  for (const d of DIMS) {
    const pts = QUESTIONS.flatMap((q, i) => (q.dim === d && levels[i] !== null ? [POINTS[levels[i]!]] : []))
    dims[d] = pts.length ? pts.reduce((a, b) => a + b, 0) / pts.length : 0
  }
  const partial = QUESTIONS.some((_, i) => levels[i] === null)

  const weighted = DIMS.reduce((s, d) => s + dims[d] * WEIGHTS[d], 0)
  const ranked = [...DIMS].sort((a, b) => dims[a] - dims[b])
  const weakest = ranked[0]
  const strongest = ranked[ranked.length - 1]

  // Cross-checks: answers that are hard to hold at the same time lower the score.
  const flags: FlagId[] = []
  if (at('parallel') >= 3 && at('spend') <= 1) flags.push('swarmOnBudget')
  if (at('multiple') >= 3 && at('verify') <= 1) flags.push('unmeasured')
  if (at('parallel') >= 3 && at('security') <= 2) flags.push('openDoor')
  if (dims.frontier >= 70 && dims.workflow <= 30) flags.push('theoryOnly')

  const behaviour = (1 - WEAKEST_LINK) * weighted + WEAKEST_LINK * dims[weakest]
  let knowledge: Result['knowledge'] = null
  const known = KNOWLEDGE.map((_, i) => levels[QUESTIONS.length + i])
  if (known.every((a) => a !== null)) {
    const marks = known.map((a, i) => markFor(i, a!))
    const right = marks.filter((m) => m === 'right').length
    knowledge = { marks, right, score: marks.reduce((s, m) => s + KNOWLEDGE_POINTS[m], 0) / marks.length }
    // Reported practice well ahead of what the person can explain.
    if (weighted >= 60 && right < KNOWLEDGE.length / 2) flags.push('overclaim')
  }
  const penalty = flags.reduce((s, f) => s + FLAG_PENALTY[f], 0)

  const base = knowledge ? (1 - KNOWLEDGE_WEIGHT) * behaviour + KNOWLEDGE_WEIGHT * knowledge.score : behaviour
  const composite = Math.max(0, Math.min(100, base - penalty))

  let topPct = scoreToTopPct(composite)
  const gatedOne = topPct < ONE_PCT_GATE_PCT && !meetsOnePct({ parallel: at('parallel'), recurring: at('recurring'), verify: at('verify') })
  if (gatedOne) topPct = ONE_PCT_GATE_PCT
  const gated = topPct < FRONTIER_GATE_PCT && at('source') < 4
  if (gated) topPct = FRONTIER_GATE_PCT

  return {
    dims,
    weighted,
    behaviour,
    knowledge,
    penalty,
    composite,
    topPct,
    tier: tierFor(topPct),
    band: bandFor(topPct),
    months: scoreToMonths(composite),
    flags,
    weakest,
    strongest,
    gated,
    gatedOne,
    partial,
  }
}

/**
 * "34", "9.2", "1.4", "0.34", "0.0001" — no trailing noise, never scientific notation.
 * A value just outside a tier never rounds onto its boundary: 1.03 reads "1.1", not "1",
 * so the number shown always agrees with the tier shown.
 */
export function formatPct(p: number): string {
  const step = p >= 10 ? 1 : p >= 1 ? 0.1 : 10 ** (Math.floor(Math.log10(p) + 1e-9) - (p < 0.01 ? 0 : 1))
  const decimals = Math.min(4, Math.max(0, Math.round(-Math.log10(step))))
  let v = Math.round(p / step) * step
  if (TIER_LADDER.some(({ within }) => p > within && v <= within + 1e-12)) v = Math.ceil(p / step - 1e-9) * step
  const s = v.toFixed(decimals)
  return decimals ? s.replace(/0+$/, '').replace(/\.$/, '') : s
}

/** Quarter of the AI world someone is living in, `months` away from `now`. */
export function displacedQuarter(months: number, now = new Date()): { year: number; quarter: number } {
  const d = new Date(now.getFullYear(), now.getMonth() + months, 1)
  return { year: d.getFullYear(), quarter: Math.floor(d.getMonth() / 3) + 1 }
}

// ── Sharing: one character per item in the URL, in ITEMS order; "x" marks an item that was never asked ──
export function encodeAnswers(levels: Sheet): string {
  return levels.map((l) => l ?? 'x').join('')
}

/** Earlier question sets, by code length. A link in one of them still opens; the items it lacks stay unanswered. */
const FIRST_15 = ['retest', 'horizon', 'source', 'parallel', 'waiting', 'recurring', 'spend', 'quota', 'allocate', 'verify', 'fix', 'taste', 'multiple', 'giveup', 'security']
const EARLIER: Record<number, string[]> = {
  15: FIRST_15,
  20: [...FIRST_15, 'cite', 'longrun', 'bill', 'ab', 'inject'],
}

/** Answers saved or shared under an earlier question set, moved to today's positions. */
export function fromEarlier(values: readonly (number | null)[]): (Level | null)[] | null {
  const layout = EARLIER[values.length]
  if (!layout) return null
  const out: (Level | null)[] = ITEMS.map(() => null)
  layout.forEach((id, i) => {
    const j = ITEMS.findIndex((q) => q.id === id)
    if (j >= 0) out[j] = values[i] as Level | null
  })
  return out
}

/** The only gaps a sheet may have: exactly the items one of the earlier question sets lacked. */
const GAPS = Object.values(EARLIER).map((layout) => ITEMS.map((q) => (layout.includes(q.id) ? '.' : 'x')).join(''))

export function decodeAnswers(s: unknown): (Level | null)[] | null {
  if (typeof s !== 'string' || !s) return null
  if (new RegExp(`^[0-4x]{${ITEMS.length}}$`).test(s)) {
    const gaps = s.replace(/[0-4]/g, '.')
    if (gaps.includes('x') && !GAPS.includes(gaps)) return null
    return [...s].map((c) => (c === 'x' ? null : (Number(c) as Level)))
  }
  return /^[0-4]+$/.test(s) ? fromEarlier([...s].map(Number)) : null
}

/** Position 0–1 along the log axis that runs from 100% (left) to 0.0001% (right). */
export function logPosition(topPct: number): number {
  return Math.min(1, Math.max(0, (2 - Math.log10(topPct)) / 6))
}

/** Game-style grade shown beside each tier. */
export const RANK: Record<TierId, string> = {
  spectator: 'D',
  chat: 'C',
  power: 'B',
  rebuilder: 'A',
  operator: 'S',
  architect: 'SS',
  frontier: 'SSS',
}

/** Tiers from the top down, each with the "top X%" a result must be within to reach it. */
export const TIER_LADDER: { tier: TierId; within: number }[] = [
  { tier: 'frontier', within: 0.0005 },
  { tier: 'architect', within: 0.05 },
  { tier: 'operator', within: 1 },
  { tier: 'rebuilder', within: 5 },
  { tier: 'power', within: 20 },
  { tier: 'chat', within: 50 },
  { tier: 'spectator', within: 100 },
]
