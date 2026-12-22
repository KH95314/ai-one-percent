import { describe, expect, it } from 'vitest'
import { comparisonLine } from './copy'
import { pyramidLayout } from './pyramid'
import { TIER_LADDER } from './scoring'

describe.each([[710, 486], [320, 490], [272, 490]])('pyramid at %i × %i', (width, height) => {
  it.each(TIER_LADDER)('places $tier in a repeatable, bounded crowd', ({ tier }) => {
    const rows = pyramidLayout(width, height, tier)
    expect(rows).toEqual(pyramidLayout(width, height, tier))
    expect(rows).toHaveLength(7)
    expect(rows.map((r) => r.tier)).toEqual(TIER_LADDER.map((r) => r.tier))
    expect(rows[0].figures).toHaveLength(1)
    rows.forEach((row, i) => {
      if (i) expect(row.figures.length).toBeGreaterThan(rows[i - 1].figures.length)
      expect(row.figures.filter((f) => f.hero)).toHaveLength(row.tier === tier ? 1 : 0)
      for (const box of [row.label, ...row.figures]) {
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.y).toBeGreaterThanOrEqual(row.label.y)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
        expect(box.y + box.height).toBeLessThanOrEqual(height)
      }
      for (const figure of row.figures) {
        expect(figure.x + figure.width).toBeLessThan(row.label.x)
        expect(figure.y + figure.height).toBeLessThan(row.label.y + row.label.height)
      }
    })
  })
})

it('marks nobody on the home page preview', () => {
  expect(pyramidLayout(710, 486, null).some((row) => row.active || row.figures.some((f) => f.hero))).toBe(false)
})

it('rounds comparison denominators to two significant digits and omits the lower half', () => {
  expect(comparisonLine(50, 'en')).toBe('About 1 in 2 people get here')
  expect(comparisonLine(17, 'en')).toBe('About 1 in 5.9 people get here')
  expect(comparisonLine(0.0034, 'zh')).toBe('約每 29,000 人只有 1 人到這裡')
  expect(comparisonLine(0.0001, 'en')).toBe('About 1 in 1,000,000 people get here')
  expect(comparisonLine(50.01, 'zh')).toBe('')
})
