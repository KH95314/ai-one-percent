import { MIN_TAIL } from './bench'
import { modelTopPct } from './scoring'

/**
 * Percentile anchors measured on real composites: one per whole score from 0 to 100, so the
 * hand-set model's own breakpoints are kept wherever the model fills in.
 *
 * - Where at least MIN_TAIL respondents reach a score: top % = share × (those at or above it) / n.
 * - Below the lowest respondent: a straight line from 100% down to share × 100%.
 * - Above the last score that MIN_TAIL respondents reach, the sample says too little. The curve
 *   continues in the model's shape, scaled to meet the last measured point, so it keeps falling
 *   at the model's rate instead of going flat.
 *
 * `share` is the share of the population the respondents stand for (see DEFAULT_SAMPLE_SHARE).
 */
export function buildAnchors(composites: readonly number[], share: number): [number, number][] {
  const sorted = [...composites].sort((a, b) => a - b)
  const n = sorted.length
  if (!n) throw new Error('no composites')
  const atLeast = (s: number) => {
    const i = sorted.findIndex((c) => c >= s - 1e-9)
    return i === -1 ? 0 : n - i
  }
  const lowest = sorted[0]
  const anchors: [number, number][] = []
  let prev = 100
  let tailScale: number | null = null
  for (let s = 0; s <= 100; s++) {
    const c = atLeast(s)
    let y: number
    if (s === 0) y = 100
    else if (c === n) y = 100 - (100 - share * 100) * (s / lowest)
    else if (c >= MIN_TAIL && tailScale === null) y = (share * 100 * c) / n
    else {
      tailScale ??= prev / modelTopPct(s - 1)
      y = modelTopPct(s) * tailScale
    }
    y = Math.max(0.0001, Math.min(prev, y))
    anchors.push([s, Number(y.toPrecision(4))])
    prev = y
  }
  return anchors
}

/** The middle value; the mean of the two middle values for an even count. */
export function median(values: readonly number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}
